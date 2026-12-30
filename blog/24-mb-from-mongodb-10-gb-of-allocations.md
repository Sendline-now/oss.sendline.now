---
title: "How I read 24 MB from MongoDB and allocated 10 GB"
description: "I removed a JSON round trip and allocated an extra 7.3 GB. Later, I added 1 ms of latency and my old code beat my new library."
author: shadowsmind
date: 2026-12-23
libraries: mongo4s
image: 24-mb/cover.jpg
thumb: 24-mb/thumb.jpg
---

# How I read 24 MB from MongoDB and allocated 10 GB

*This post was [first published in Russian on Habr](https://habr.com/ru/articles/1124226/).*

<img src="24-mb/comic.jpg" width="739" height="416" alt="A comic. A man holds out a 24 MB box: But I only read 24 MB! A worn-out garbage collector in a GC vest leans on a broom: Existence is pain, Jerry! Next to them is a pile of byte[], String, char[], Matcher and int[] boxes with a sign: 10 GB of allocations">

How do you fit 10 GB into a 2 GB heap? With a GC like that, I could have allocated more. I just ran out of documents.

Digging through the service's Git history, I found two commits twelve days apart. I ran the same benchmark against both versions of the MongoDB code.

**October 24, 2025.** Read 100,000 events from MongoDB. Turn each document into a JSON string and immediately parse it back into an `Event`. 3 seconds. 2.5 GB allocated.

**November 5.** New codecs. No more round trip through JSON. 4.4 seconds. 9.8 GB allocated.

The whole collection was 24 MB.

Both commits are mine.

In 2023 I picked mongo4cats, a Scala library for MongoDB, and it fit right in. Over the next three and a half years the service started processing a lot more data, and the code I'd built on top of mongo4cats grew into a library other teams used too. By 2026 I was ready to build directly on the official MongoDB Reactive Streams driver, `mongodb-driver-reactivestreams`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="24-mb/timeline-dark.svg">
  <img src="24-mb/timeline-light.svg" width="739" height="320" alt="How the service's MongoDB code changed from 2023 to 2026: mongo4cats with circe, mongo4cats with toJson, an in-house library with medeia, mongo4s 2.0.0, mongo4s 7.2.1">
</picture>

So where did those extra 7.3 GB come from? While the profiler loads, let me explain how a JSON string got between BSON and `Event` in the first place.

At startup the service reads whole collections from MongoDB to warm up its cache. `EventRepository`, for example, returns the events as an `fs2.Stream[F, Event]`. After that, updates arrive in batches.

The service is closed source, so I built a [benchmark harness](https://github.com/Sendline-now/mongodb-scala-bench) with a stand-in data model. I ported the MongoDB layer from each snapshot, keeping the original dependencies where I could.

The November build allocated 10.37 GB in the service and 9.84 GB in the harness. That's the total over one pass through the collection. The GC kept up.

The test collection holds 100,000 events (`Event`), 240 bytes of BSON each on average. That's where the 24 MB comes from. For comparison I added 20,000 documents from a `Participant` collection, with names in 12 languages.

In JMH, on one thread, I ran a read of the whole collection, a lookup by ID and a bulk upsert. Everything on one machine, including MongoDB 8.0 in Docker.

In the full read I decoded every event and counted it with `.compile.count`. I never built the cache.

## 2023. Should I write my own wrapper?

February 2023. The project is on Scala 3, cats-effect 3 and fs2, written in tagless final style. To find an event by ID I need an `F[Option[Event]]`, to warm up the cache an `fs2.Stream[F, Event]`.

What were my options back then?

- **[ReactiveMongo](https://github.com/ReactiveMongo/ReactiveMongo)**. `find(...).one[Event]` returns a `Future[Option[Event]]`. I'd have to wrap it in `F`.
- **The official MongoDB Scala driver**. It has its own `Observable`, and an artifact for Scala 3 appeared only [in 5.7.1](https://www.mongodb.com/docs/languages/scala/scala-driver/current/reference/whats-new/).
- **The official MongoDB Java driver for [Reactive Streams](https://www.mongodb.com/docs/languages/java/reactive-streams-driver/current/read/retrieve-data/)**. It returns an `org.reactivestreams.Publisher`, and the wrapper for cats-effect and fs2 is up to me.
- **[mongo4cats](https://github.com/Kirill5k/mongo4cats)**. A ready-made wrapper over that same driver, built on cats-effect and fs2.

I'm a simple person. I see cats, I'm in.

I got lucky with the codecs too. `Event` and `Participant` were already traveling between services as JSON, through circe. All that was left was to add `mongo4cats-circe` and write one line per model.

```scala
given MongoCodecProvider[Event]       = deriveCirceCodecProvider
given MongoCodecProvider[Participant] = deriveCirceCodecProvider
```

Here is `findByIds` from `EventRepository`. `collection` is a `MongoCollection[F, Event]` from mongo4cats. `Filter` and `Projection` come from there too.

```scala
def findByIds(ids: List[EventId]): F[List[Event]] =
  collection
    .find(Filter.in("id", ids))
    .projection(Projection.excludeId)
    .all
    .map(_.toList)
```

The service lived on mongo4cats for three and a half years, and I sincerely thank its author for that.

### One line per model, two ASTs per document

```text
BSON bytes → mongo4cats.bson.BsonValue → io.circe.Json → Event
```

[`ContainerValueReader`](https://github.com/Kirill5k/mongo4cats/blob/v0.6.13/modules/kernel/src/main/scala/mongo4cats/codecs/ContainerValueReader.scala) from mongo4cats reads the fields from the driver's `org.bson.BsonReader` and builds a `mongo4cats.bson.BsonValue`. Then [`CirceJsonMapper.fromBson`](https://github.com/Kirill5k/mongo4cats/blob/v0.6.13/modules/circe/src/main/scala/mongo4cats/circe/CirceJsonMapper.scala) turns it into `io.circe.Json`, and from that `io.circe.Decoder[Event]` builds the case class.

All three steps allocate. I get one `Event`. The GC does better: it gets two intermediate ASTs at once (`mongo4cats.bson.BsonValue` and `io.circe.Json`).

I was perfectly happy with that trade. The same codecs for the services and for the database.

### How not to kill a stream with a decoding error

In June 2023 the cache warm-up hit a document my decoder could not read. That was the end of the stream, and of the service's startup along with it.

MongoDB does have a schema, actually. It's just spread across every version of every service that has ever written to the collection.

During a cache warm-up you can skip a document like that: log it together with the error and read on.

But `MongoCollection[F, Event]` from mongo4cats returns fully decoded `Event` instances. The driver itself calls the decoder, and by the time the error reaches fs2 the stream is already over. From here on I'll call this a strict read.

For writes I kept `MongoCollection[F, Event]`, and for reads I opened the same collection as a `MongoCollection[F, Document]` from mongo4cats. In the code below it's `docCollection`. Now the driver returns a `mongo4cats.bson.Document`. After that my own code calls `io.circe.parser.decode` and deals with the `Left`.

A temporary solution, of course.

Here is what that temporary `findAll` looked like more than two years later, in the commit from October 24, 2025. The method comes from `BaseMongoRepository`, the base class of the service's repositories, so it says `A` instead of `Event`.

```scala
def findAll: fs2.Stream[F, A] =
  docCollection.find.projection(Projection.excludeId).stream.flatMap { doc =>
    val json = doc.toJson
    decode[A](json) match
      case Right(entity) => fs2.Stream.emit(entity)
      case Left(ex) =>
        fs2.Stream.eval(
          logging.error(s"Skip $entityName when findAll", ex, json.asLogValue("doc"))
        ) >> fs2.Stream.empty
  }
```

On an error, the document goes to the log together with the exception. `fs2.Stream.empty` ends only the inner stream of that one document. The rest of the events reach the cache, and the service starts.

On its way to the cache a document now passed through five states of matter.

```text
BSON bytes → mongo4cats.bson.Document → JSON string → io.circe.Json → Event
```

For 100,000 events the code creates 100,000 JSON strings, only to parse them on the spot. I added `toJson` and `decode` to `findByIds` as well. What did it cost?

I took two neighboring commits, from June 28 and 29, 2023. Both use mongo4cats 0.6.13. The documents in the test are valid, so logging isn't part of the measurement.

| What we read | Strict read | Through `toJson` and `decode` |
|---|---:|---:|
| `findAll`, 100,000 events | 3.28 ± 0.44 s · 3.11 GB | 3.10 ± 0.24 s · 3.24 GB |
| `findByIds`, 100 IDs | 0.86 ms · 1.27 MB | 1.20 ms · 1.46 MB |
| `findByIds`, 1,000 IDs | 5.31 ms · 12.46 MB | 10.28 ms · 25.02 MB |

For 1,000 IDs, the price was easy to remember. Twice the time, twice the bytes.

In the stream, though, a hundred thousand JSON strings **got lost in the margin of error**. In terms of time, that is. They did leave tracks in the heap: another 130 MB per pass.

### What the stream spends three seconds on

The mongo4cats subscriber puts what it has read into a queue, and fs2 takes it from there. This is what happens to every document.

```scala
override def onNext(el: T): Unit = dispatcher.unsafeRunSync(queue.offer(el.asRight))
```

The driver hands over documents one at a time. For each one, the driver's thread waits until the cats-effect `Dispatcher` has run `queue.offer`. A hundred thousand documents, a hundred thousand calls to `unsafeRunSync`.

I put a timer around that line. The table shows the average of five passes.

| Where I measured | Strict read | Through `toJson` |
|---|---:|---:|
| The whole stream | 2,984 ms | 3,125 ms |
| Inside `unsafeRunSync`, total | 2,700 ms | 2,971 ms |
| The rest | 284 ms | 154 ms |

`unsafeRunSync` takes 90% of the time in a strict read and 95% through `toJson`. The timer covers both the work and the waiting. I got the last row by subtraction.

JSON parsing happens on the other side of the queue, in fs2. While the driver waits for `queue.offer`, fs2 can parse the previous document.

Allocations tell a similar story. According to JFR, cats-effect and fs2 account for 59% of everything the JVM allocated in a strict read. And I'd only come to see what JSON costs.

I'll come back to this `onNext`.

### Where did the extra 12 MB per batch come from?

`findByIds` behaves differently. On a hundred IDs it gained 191 KB of allocations, on a thousand it gained **12.56 MB**. The batch grew tenfold, the difference in bytes allocated grew 66-fold.

Both methods decode the same way. After that `findAll` hands events to the stream one by one, while `findByIds` collects them into a `List`.

```scala
val (entities, errors) =
  docs.foldLeft((List.empty[A], List.empty[(String, Throwable)])) {
    case ((result, errors), doc) =>
      val json = doc.toJson
      decode[A](json) match
        case Right(entity) => (result :+ entity, errors)
        case Left(ex)      => (result, errors :+ (json, ex))
  }
```

The culprit is `result :+ entity`. To add an element to the end of a `List`, the whole list has to be copied. One `:+` is O(n), the whole `foldLeft` is O(n²).

For exactly 1,000 results, that copies `0 + 1 + … + 999 = 499,500` list nodes.

I checked it on the same build with mongo4cats 0.6.13. `toJson` and `decode` stay, but a `ListBuffer` collects the list.

| Batch of 1,000 events | Time | Bytes allocated |
|---|---:|---:|
| Strict read | 4.80 ms | 12.2 MB |
| `toJson` and `decode`, list built with `:+` | 9.80 ms | 24.1 MB |
| `toJson` and `decode`, list built with `ListBuffer` | 8.26 ms | 12.1 MB |

At 24 bytes a node, I'd expect 499,500 copies to take about 12 MB. Replacing `:+` with `ListBuffer` saved **11.98 MB**.

After the change the allocations match a strict read. What remains is a difference of 3.5 ms per batch.

### Now find the typo

An external provider knows an event as `"ABC"`, the service knows it as `42`. The mapping is stored in `SourceLink`. This is how `SourceLinkRepository` looked it up with `Filter` from mongo4cats.

```scala
val filter = Filter
  .eq("kind", kind.value)
  .and(Filter.eq("source", source.value))
  .and(Filter.eq("source_id", sourceId))
```

There's no typo. But change `"source_id"` to `"soruce_id"` and it all still compiles. The query returns an empty result. To the calling code that's exactly the same answer as "we have not received this event yet".

By the fall of 2025 `SourceLinkRepository` had 14 methods, 30 field names as strings and eight copies of the same litany: `toJson`, `decode`, log, skip. The file had grown to 285 lines.

You could move the filter into a shared method. Then the typo would be shared as well.

In mongo4s the compiler ended up checking both the field name and the type of the value. I'll [come back](#so-what-about-the-typo) to this filter.

## 2024–2025. How `BaseMongoRepository` grew into an in-house library

`findAll` with its `doc.toJson` lived in `BaseMongoRepository[F, A, Id]`, next to `findByIds` and `upsert`. In February 2024 I started moving that class into a separate library on top of mongo4cats.

The filter by key is needed to read a `SourceLink`, to upsert it and to delete it. If the key changes, you have to remember all three methods. Preferably on the same day.

That's how `PrimaryKey[E, Key]` came about, a type class that gets the key out of an entity and builds a filter from it. With it, `findMany`, `upsertMany` and `deleteMany` can be implemented once, in `BaseMongoRepository`. Both `PrimaryKey` and `BaseMongoRepository` later moved into mongo4s.

On reads the library turned a `mongo4cats.bson.Document` into a JSON string and parsed it right away. And here is one of its first encoders for writes.

```scala
override def encode(a: A): Document =
  Document.parse(writeToString(a))
```

`writeToString` from jsoniter creates a string, `Document.parse` from mongo4cats parses it. Perfect symmetry.

In the summer of 2025 I moved the in-house library to [medeia](https://github.com/medeia/medeia). It works with `org.bson.BsonValue` from the Java driver. At last I could throw out the whole circus with JSON strings.

Until November the service lived the old way, on `toJson`. On November 5, 2025 it moved to version 1.3.0 of the in-house library. `MongoCollection` here is from mongo4cats, `BsonDocumentCodec` is from medeia.

```scala
given PrimaryKey[Event, EventId] = PrimaryKey.id(_.id)
given BsonDocumentCodec[Event]   = ConfiguredBsonDocCodec.derived

private final class Impl[F[*]: Async](collection: MongoCollection[F, Event])
    extends BaseMongoRepository[F, Event, EventId](collection) with EventRepository[F]
```

Of the 285 lines in `SourceLinkRepository`, 94 were left. The whole repository layer went from 1,075 lines to 797. The codec files, on the other hand, grew from 38 lines to 150.

I plugged the medeia codec into the collection itself. The driver does the decoding again, and `getAll` from `BaseMongoRepository` returns fully decoded `Event` instances. Reads became strict once more, so the decoder had to understand everything that had piled up in the database over almost three years.

<details>
<summary>Why a small ID is worse than a big one</summary>

I ran into this one in the service. The benchmark data doesn't reproduce it. Before the move to medeia, IDs were written by circe and `mongo4cats-circe`. In Scala I have a `Long`. In MongoDB it's sometimes `int32` and sometimes `int64`.

circe turns a `Long` into a JSON number. Then [`CirceJsonMapper` from mongo4cats-circe](https://github.com/Kirill5k/mongo4cats/blob/v0.7.13/modules/circe/src/main/scala/mongo4cats/circe/CirceJsonMapper.scala#L66-L81) tries `toInt` first. If the number fits, it writes `int32`. If not, `int64`.

Reads worked just fine. Both BSON types became a JSON number, and [`Decoder[Long]` from circe](https://github.com/circe/circe/blob/v0.14.15/modules/core/shared/src/main/scala/io/circe/Decoder.scala#L873-L879) happily read it as a `Long`.

The `Long` decoder in medeia expects exactly `INT64` in the BSON. A big ID was read without trouble. A small one did this.

```text
BsonDecoderError$TypeMismatch: expected: INT64, actual: INT32
```

For `VenueId` (the ID of a venue, a wrapper over `Long` in the service) I allowed both on reads. The encoder always writes `int64`. `BsonDecoder` and `TypeMismatch` here are from medeia, `BsonType` is from the Java driver.

```scala
given BsonDecoder[VenueId] = bson =>
  bson.getBsonType match
    case BsonType.INT32 => Right(VenueId(bson.asInt32().getValue))
    case BsonType.INT64 => Right(VenueId(bson.asInt64().getValue))
    case otherType      => Left(TypeMismatch(otherType, BsonType.INT64))
```

First prize goes to a date field. Over the years it managed to be a string, a `timestamp` and a `date` in the database. The codec still reads all three.

</details>

## I removed JSON and got 9.8 GB of allocations

I take the commits from October 24 and November 5, 2025. The versions of Scala, cats-effect, fs2, the driver and mongo4cats are the same. In November there's one AST left between BSON and `Event`, `org.bson.BsonValue`. It should have gotten faster, right?

| Operation | October 24 · circe | November 5 · medeia |
|---|---:|---:|
| Read by 1,000 IDs | 10.2 ms · 23.6 MB | 16.0 ms · 85.7 MB |
| Stream of 100,000 events | 3.01 s · 2.49 GB | 4.36 s · 9.84 GB |
| Bulk upsert of 1,000 events | 32.4 ms · 8.6 MB | 43.2 ms · 89.2 MB |

I got stuck staring at the last row. Where do another 80 MB per thousand events come from on a write?

My first suspect was `org.bson.BsonValue`, so I went to JFR. Reads had swollen too, and I started with them. I took the profile on reads of a **batch of 1,000 IDs** in the November build. I computed the shares from the total `weight` of the `jdk.ObjectAllocationSample` events, 4,423 of them.

| Share of bytes allocated | Where |
|---:|---|
| **86%** | one function in my in-house library, `toSnakeCase` |
| 3% | the rest of the medeia code |
| 2% | the driver and `org.bson`, including the `BsonValue` AST |
| 9% | everything else, almost all of it the threads reading from the socket |

Eighty-six percent. To turn camelCase into snake_case.

```scala
private def toSnakeCase(source: String): String =
  source.trim
    .replaceAll("([a-z0-9])([A-Z])", "$1_$2")
    .replaceAll("([A-Z]+)([A-Z][a-z])", "$1_$2")
    .replaceAll("[^A-Za-z0-9]+", "_")
    .replaceAll("_+", "_")
    .replaceAll("^_|_$", "")
    .toLowerCase

implicit def deriveOptions[T]: GenericDerivationOptions[T] =
  GenericDerivationOptions(keyTransformation = { case s => toSnakeCase(s) })
```

I'd passed my own `toSnakeCase` to medeia as its `keyTransformation`. And medeia dutifully called it for every field of every document. In both directions, so the extra megabytes on writes come from here as well.

For every 1,000 events decoded, with 13 fields each, not counting nested ones, that makes `13 × 5 × 1000 = 65,000` calls to `replaceAll`. A thousand times over, the code finds out that `startsAt` in snake_case is `starts_at`. On the thousandth time nothing has changed.

JFR works out shares from samples, so this is only an estimate. That's why I took the same build and changed one thing. Instead of running `toSnakeCase` on every field of every document, the codec looked up the answer in a `Map`.

| Field names | Batch of 1,000 IDs | Stream of 100,000 events |
|---|---:|---:|
| `toSnakeCase` | 16.0 ms · 86.5 MB | 4.25 s · 10.02 GB |
| Precomputed field names | 3.5 ms · 4.5 MB | 3.11 s · 1.69 GB |

This is a separate run, so the numbers for `toSnakeCase` differ slightly from the table with the two commits.

**8.3 GB.**

That's how much less the stream allocates when the names come from a `Map`.

Wait, didn't I only add 7.3 GB?

That was October versus November. With the field names precomputed, the November build allocates less than October did.

And the stopwatch says three seconds again. I have seen that number somewhere.

The hundred thousand `unsafeRunSync` calls in `onNext` have not gone anywhere.

The batch of a thousand IDs lost 95% of its allocations and is read 4.6 times faster. Writes tell the same story, 7.8 MB instead of 90.6.

I have no complaints about medeia. It called what it was given.

### `Participant` is doing fine. As long as you only read

In December 2025, for a different reason, I wrote a decoder by hand for `Participant`, the second collection in my tests, and hardcoded the field names. The encoder stayed derived.

I compared the builds from November 5, 2025 and September 2, 2026, the last one before the move to mongo4s. A batch of a thousand IDs went from 10.75 ms to 4.47, and its allocations from 51.1 MB to 9.1 MB. Writes were 48.1 MB and stayed 48.1 MB. The regexes were still there.

I could have precompiled all five regexes. But why compute a field name while processing a document at all, if it's already known when the codec is created?

## Fourteen documents per gigabyte

So far the stream has been reading the whole collection. What if I need only the first event?

I take the October 2025 build on mongo4cats 0.7.13, give the JVM a gigabyte of heap and set out to run this query 500 times in a row.

```scala
repository.findAll.take(1).compile.drain
```

I made it to fourteen.

The fifteenth ended in `OutOfMemoryError: Java heap space`. On the next four runs I got through 13, 12, 11 and 11 calls. In the luckiest run the server managed to send 252 MB. Twelve cursors were left open.

```scala
override def onNext(el: T): Unit = dispatcher.unsafeRunSync(queue.offer(el.asRight))
override def onSubscribe(s: Subscription): Unit = s.request(Long.MaxValue)
```

The mongo4cats subscriber asks for `Long.MaxValue` elements right away. Then every `onNext` synchronously runs, through the `Dispatcher`, an effect that puts the element into a queue of 1,024 slots. When the queue is full, `offer` waits. The backpressure works inside `onNext`.

Now look at where the subscriber saved the `org.reactivestreams.Subscription`.

Nowhere. When the stream ends in fs2, there's nothing left to call `cancel()` on. Only fs2 knows that a single document was needed. The driver keeps calling `onNext`.

The `Dispatcher` closes together with the stream. And what happens to the `onNext` that's waiting for its `offer` at that very moment?

I checked it on a copy of this subscriber with counters added. I ran `take(1)` eight times on cats-effect 3.6.3 and got five stuck driver threads. Each time the queue wasn't full, and the last `offer` had never started. The other three times `onNext` got an `IllegalStateException: Dispatcher already closed`. On cats-effect 3.7.1 with the same subscriber, seven out of eight got stuck.

Judging by the [source of `Dispatcher`](https://github.com/typelevel/cats-effect/blob/v3.6.3/std/shared/src/main/scala/cats/effect/std/Dispatcher.scala), this is how it can hang. On close it first stops the workers that run the tasks, and only then sets the flag that says it's closed. If `onNext` lands in that gap, its `offer` goes to a worker that no longer exists. There will be no exception, and nobody will complete the `Promise`. That's where the driver's thread stays.

### A queue of 1,024 slots. So why a gigabyte?

The subscriber asked for everything, so the driver puts `batchSize = Integer.MAX_VALUE` into the request. The server fills a batch like that up to 16 MiB. With `_id` included, 67,652 events fit in one batch. My query excluded `_id`, so MongoDB squeezed in 72,638.

The driver decodes the whole batch and walks the list, calling `onNext` for each document. Here is the stack of a stuck thread, with the irrelevant parts removed.

```text
cats.effect.std.DispatcherPlatform.unsafeRunSync
mongo4cats.syntax$PublisherSyntax$$anon$4.onNext
java.util.ArrayList$ArrayListSpliterator.forEachRemaining
com.mongodb.reactivestreams.client.internal.BatchCursorFlux.lambda$recurseCursor$4
```

The thread is stuck on one document and holds on to the whole list. Really the whole list?

After three hangs I counted the objects in the heap and found 217,914 instances of `mongo4cats.bson.BsonValue.BArray`. And an event has exactly one array, `participantIds`.

217,914 / 72,638 = 3.

There they are, in all their glory. Three whole batches, 89 MB each.

The subscriber in mongo4cats 0.6.13 is the same, but with the libraries of June 2023 nothing got stuck. All 500 repeats went through, zero open cursors, and the heap stayed around 27 MB. In cats-effect 3.5.1 a late `onNext` gets an `IllegalStateException: dispatcher already shutdown`, and that ends the read. By then the server has already sent its 16 MiB batch, though. Over 500 events that added up to 8.4 GB of traffic.

I kept mongo4cats at 0.6.13 and bumped cats-effect from 3.5.1 to 3.6.3. That build also used a newer version of cats and Scala 3.3.7 instead of 3.3.0. Same subscriber. Out of heap on the eleventh try. And it looks like an ordinary dependency update.

In September 2026 the subscriber was rewritten in mongo4cats 0.8.0. It no longer asks for everything at once, doesn't go through the `Dispatcher`, and cancels the subscription when the stream ends. With it the same code went through all 500 repeats, at 3 ms each. No new open cursors were left.

## Why I wrote mongo4s

August 2026. I have no idea yet about the 10 GB of allocations or the stuck `take(1)`. I dug all of that up while writing this post.

But the service crunches far more data than in 2023, and at startup it still reads whole collections.

By then I'd moved the common repository logic into a library, sorted out composite keys, switched to medeia and finally gotten rid of JSON strings.

And what if tomorrow I need to skip a broken document during the warm-up again?

Again I'd open one collection twice, decode the documents myself and write a `flatMap` with error handling. I'd written that code before. In places, eight times in one file.

I wanted to choose, right in the query, how decoding errors are handled. In some places it's easier to fail on the first broken document. For a cache warm-up, give me an `Either` per document, and I'll deal with the `Left` myself. And I really wanted to get by with one collection and one codec for `Event`.

A strict read doesn't need an intermediate AST either. An `Event` can be built straight from BSON.

And why am I writing `"source_id"` in a filter again, if `SourceLink` already has `sourceId: String`? The compiler knows both the field's name and its type.

On top of that, other teams wanted ZIO and Kyo support in the in-house library. Easy, I thought. It's all `F` anyway.

```scala
def findMany(ids: List[Key]): F[List[E]]
def getAll: Stream[F, E]
```

See that `Stream` on the second line? That's `fs2.Stream`. So much for "it's all `F`".

Even if I found a cats-effect `Async` instance for ZIO, I'd still be handing the ZIO team an `fs2.Stream` when they asked for a `ZStream`.

In 2023 I picked mongo4cats precisely because cats-effect and fs2 came out of the box. And now I have to decouple the whole library from them.

The repositories are already mine, and so are the codecs. In three and a half years I have worked out what I want the query DSL to look like. If the API has to be redone for other runtimes too, there will be almost nothing left of mongo4cats inside.

That's how I ended up writing [mongo4s](/mongo4s/), a library for working with MongoDB in Scala 3 on top of the official `mongodb-driver-reactivestreams`.

You choose the effect, the stream and the codec. My service stayed on cats-effect and fs2. On ZIO the same `find().stream` returns a `ZStream`.

Here for the benchmarks? Skip ahead to [the part where I added 1 ms of latency and lost to my old code](#how-i-beat-mongo4cats-by-a-gigabyte-and-lost-because-of-one-millisecond).

## What the code looks like on mongo4s

Instead of `deriveCirceCodecProvider` for `Event`, I now write this.

```scala
given WireCodecConfig = WireCodecConfig.SnakeCase
given WireCodec[Event] = WireCodec.derived
```

When a `WireCodec` is created with mongo4s's `WireCodecConfig.SnakeCase` setting, the name `startsAt` is converted to `starts_at` just once. In a strict read the codec builds an `Event` straight from the Java driver's `org.bson.BsonReader`. Of the two ASTs I was so generously handing to the GC in 2023, not one is left.

And here are two tasks from the beginning of the post, the lookup by an external ID and the read with error handling. The mongo4s version is 7.2.1.

### So what about the typo?

Instead of three field names as strings in every query, I describe the composite key of `SourceLink` once, with `PrimaryKey` from mongo4s.

```scala
given PrimaryKey[SourceLink, (Source, String, ItemKind)] =
  PrimaryKey.of(_.source, _.sourceId, _.kind)
```

Now a lookup by key takes one line. `links` here is the `SourceLinkRepository`.

```scala
links.findOne((Source.Beta, "ABC", ItemKind.Event))
```

And here is the filter where I asked you to find a typo, now on mongo4s.

```scala
links.findByFilter(
  Field.of[SourceLink](_.kind).equalTo(kind)
    && Field.of[SourceLink](_.source).equalTo(source)
    && Field.of[SourceLink](_.sourceId).equalTo(sourceId)
)
```

The `Field.of` macro from mongo4s checks the path to the field at compile time. If I mistype `sourceId`, Scala says that `SourceLink` has no such field. And if I pass the internal ID instead of the external one?

```scala
val badFilter = Field.of[SourceLink](_.sourceId).equalTo(42)
```

```text
[E007] Type Mismatch Error
Found:    (42 : Int)
Required: String
```

An external ID is a `String` after all. Good thing the compiler brought it up before the query left for MongoDB.

The query and the codec share one naming strategy (`FieldNaming` from mongo4s). I write `sourceId`, MongoDB gets `source_id`.

Before the move to mongo4s, the filters and updates of the service had 28 field names as strings. After it, 36 calls to `Field.of` and not a single name as a string.

### How to keep the stream alive after a decoding error

In 2023 the service ran every document through a JSON string for the sake of one `Either`. Now you can ask for the `Either` right in the query.

```scala
collection.find().attempting.stream
// fs2.Stream[IO, Either[BsonError, Event]]
```

`collection` here is a `mongo4s.MongoCollection[IO, CatsStream[IO], Event]`. `IO` is from cats-effect, and `CatsStream` is an alias for `fs2.Stream` from `mongo4s-cats`.

During a cache warm-up you can log the `Left` and skip the document. When I need every last event, I drop `.attempting`. Reads are strict by default. A lost connection ends the stream in both cases.

There's an `.attempting` for a batch too, so the `foldLeft` with two lists and `:+` can go.

```scala
collection.find().attempting.all // IO[List[Either[BsonError, Event]]]
```

In a strict read from a collection opened with `getDirectCollection`, the codec builds an `Event` straight from `org.bson.BsonReader`. With [`.attempting`](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/core/src/main/scala/mongo4s/internal/FindQueryImpl.scala#L63-L78) the driver first reads the whole document into an `org.bson.BsonDocument` and only then gives it to the decoder. Even if the decoder returns a `Left` with a `mongo4s.bson.BsonError`, it's safe to read the next document.

The price is one intermediate AST per document, with no JSON string and no second parsing. I measured what `.attempting` costs on a hundred thousand events [below](#what-if-both-libraries-catch-the-errors).

In the service `.attempting` did its job and retired. At first the cache warm-up ran with it, and I watched the logs to see which documents were skipped and why. I made the codecs more flexible to fit them. When there were no decoding errors left in the logs, I went back to strict reads.

Along the way, other services stopped writing to these collections directly. Now they work with them only through this service's SDK, and everyone has the same codecs.

<details>
<summary>A bit more of the API: projections and tests</summary>

I need only `id` and `startsAt`. Declare a separate case class for one projection? This is where named tuples from Scala 3 came in handy.

```scala
collection
  .find(Field.of[Event](_.startsAt).gte(from))
  .selectAs[(id: EventId, startsAt: Long)]
  .all // IO[List[(id: EventId, startsAt: Long)]]
```

The `selectAs` macro from mongo4s checks the names and types of the fields at compile time, and builds the projection and the decoder of the result.

I used to inherit from `BaseMongoRepository`. Now I pass a `MongoDatabase` from mongo4s and the name of the collection to `BaseMongoRepository.direct` from `mongo4s-repositories` and get a ready-made `Repository`.

```scala
type EventRepository = Repository[IO, CatsStream[IO], Event, EventId]

def eventRepository(db: MongoDatabase[IO, CatsStream[IO]]): IO[EventRepository] =
  BaseMongoRepository.direct(db, "events")
```

`Filter`, `Update` and `Projection` in mongo4s are ordinary Scala 3 enums. You can build BSON for MongoDB from them, or you can interpret the same query in memory.

In a unit test I plug in `FakeRepository` from `mongo4s-testkit`.

```scala
val fakeEvents: IO[EventRepository] =
  IO(FakeRepository.direct[IO, CatsStream[IO], Event, EventId]())
```

</details>

### To find nothing, read the whole collection

On November 3, 2026 a commit named `hotfix mongo empty query` appeared in the service. In mongo4s before 5.1.0, an `in` filter on an empty list turned into `{$nor: [{}]}`.

What does a query like that return? Nothing. All correct. In a unit test with `FakeRepository` from mongo4s I'd have gotten the same empty list.

And how many documents does MongoDB read for that? I put 20,000 into a collection and looked at `explain("executionStats")`.

| MongoDB | `{$nor: [{}]}` | `{_id: {$in: []}}` |
|---|---:|---:|
| 6.0.28 | 20,000 | 0 |
| 7.0.50 | 20,000 | 0 |
| 8.0.40 | 20,000 | 0 |
| 8.2.12 | 0 | 0 |

The whole collection. Only 8.2 figured out that there's nothing to read.

Since [5.1.0](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/COMPATIBILITY.md#upgrading-from-50x-to-510) mongo4s sends `{_id: {$in: []}}`.

Why not return an empty list right away, without a trip to the database? For a query on its own, you can. But this `in` may turn out to be one half of a condition with `||`, and then the whole query is no longer empty.

## So how much does an AST cost?

The [open codec benchmark of mongo4s 7.2.1](https://github.com/Sendline-now/mongo4s/blob/4216511431cf1a84555a8c09e09ac835eb665c15/BENCHMARKS.md) has no MongoDB in it at all. In goes 1.1 KB of BSON, out comes an order with ten items as a case class. The machine is the same but the model is different, so these figures can't be compared with the ones for events.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="24-mb/ast-cost-dark.svg">
  <img src="24-mb/ast-cost-light.svg" width="739" height="273" alt="Four codecs read one order from BSON: hand-written 1.95 µs and 5.95 KB, WireCodec 1.96 µs and 6.73 KB, medeia 3.54 µs and 17.1 KB, mongo4cats with circe 6.56 µs and 43.4 KB">
</picture>

`WireCodec.derived` took 1.96 µs and 6.73 KB of allocations per order. A decoder written by hand took 1.95 µs and 5.95 KB. For ten nanoseconds I'm not going to write an order decoder by hand again.

medeia, through `org.bson.BsonDocument`, came to 3.54 µs and 17.1 KB of allocations, mongo4cats with circe to 6.56 µs and 43.4 KB. But these are different codecs, and they can't tell you how much of the difference is due to the AST.

The same benchmark has an aggregation, though, this time with a real MongoDB and with one and the same `WireCodec`. Each result has seven fields. In one case the codec reads them straight from `org.bson.BsonReader`, in the other the driver first builds an `org.bson.BsonDocument`.

| Read path | 10 documents | 10,000 documents | Bytes allocated for 10,000 |
|---|---:|---:|---:|
| `aggregateDirect` | 0.27 ms | 9.64 ms | 11.0 MB |
| `aggregate` through `BsonDocument` | 0.31 ms | 14.3 ms | 26.3 MB |

On ten documents the difference gets lost in the margin of error. On ten thousand `aggregateDirect` saves about 4.7 ms and 15.4 MB of allocations per query.

<details>
<summary>mongo4s next to the Java driver</summary>

The same open benchmark has a stream too. It reads 100,000 of those same orders and adds up a total. The Java driver with no wrappers did it in 253 ms and 585 MB of allocations, mongo4s with cats-effect in 256 ms and 667 MB. mongo4cats 0.8.0 took 897 ms and 5.22 GB with the circe codec, and 943 ms and 3.92 GB with zio-json.

The three milliseconds between mongo4s and the Java driver are within the margin of error, which in this benchmark goes up to 7%. But where do another 82 MB of allocations come from?

The Java driver in this benchmark has [a codec written by hand](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/benchmarks/src/main/scala/mongo4s/benchmarks/ClientBenchmark.scala), mongo4s has `WireCodec.derived`. The difference between them is 776 bytes per order. Over a hundred thousand orders that makes 77.6 MB.

So how much does mongo4s itself add?

I went back to my harness and gave both paths the same `WireCodec[Event]`. My Java subscriber requested everything up front and counted events in `onNext`. mongo4s requested batches and counted events with fs2.

On localhost, the Java driver took 80 ± 1 ms and allocated 137 MB. With mongo4s I got 81 ± 3 ms and 141 MB. I can live with that. Just keep the word "localhost" in mind.

Back to the 100,000 orders. That stream took 256 ms on cats-effect, 250 ms on ZIO, 252 ms on Kyo and 260 ms on rapid. I wouldn't choose a runtime by those ten milliseconds.

</details>

## What changed after the move

On September 2, 2026 I moved the service to mongo4s 2.0.0. Git has both variants from that day, before the move and after it.

On the in-house library, and in the mongo4s builds I measured, reads are strict, without `.attempting`. From June 29, 2023 until the move to the in-house library, the service called `toJson` and `decode` for every document, to handle errors one at a time. **All documents in the test are valid.**

The dates in the charts are the dates of the commits whose code I ported to the harness. The control build stands apart: the October 2025 code on mongo4cats 0.8.0. The service itself never had one like it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="24-mb/read-1000-dark.svg">
  <img src="24-mb/read-1000-light.svg" width="739" height="449" alt="Reading events by a list of ids in the historical versions of the service, time and allocations: 15.58 ms and 85.46 MB on the last build before the move, 3.29 ms and 2.07 MB on mongo4s 2.0.0">
</picture>

In the last build before the move, the five regexes are still on the hot path. A batch of a thousand IDs took 15.58 ms, with 85.46 MB of allocations. On mongo4s 2.0.0 it came to 3.29 ms and 2.07 MB. Almost five times as fast, with a 41× drop in bytes allocated. Then again, those regexes were mine.

The October code on mongo4cats 0.8.0 read the batch in 9.38 ms and 22.97 MB. That `findByIds` still has `toJson`, `decode` and the very same `:+`. Judging by the `ListBuffer` run, about 12 of those 23 MB are on me.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="24-mb/upsert-1000-dark.svg">
  <img src="24-mb/upsert-1000-light.svg" width="739" height="449" alt="Bulk upsert of 1,000 events, time and allocations by version: 28.7 ms and 8.5 MB for the October code on mongo4cats 0.8.0, 28.5 ms and 2.4 MB on mongo4s 7.2.1">
</picture>

On a bulk upsert of a thousand events the October 2025 build allocated 8.6 MB, the same build on mongo4cats 0.8.0 allocated 8.5 MB, and mongo4s 7.2.1 got by with 2.4 MB. The last two were neck and neck at 28.7 and 28.5 ms.

### I made the codec faster. Did anyone notice?

In 7.2.1 I made the field lookup in `WireCodec` faster. In the open benchmark one order took 2.10 µs and 7.63 KB on 7.2.0, and 1.96 µs and 6.73 KB on 7.2.1.

A batch of a thousand IDs took 3.29 ± 0.09 ms on mongo4s 2.0.0 and 3.22 ± 0.11 ms on 7.2.1. Five major versions for 0.07 ms, and even that is within the margin of error. The allocations are 2.07 MB in both cases.

One event by ID takes 0.26 ms instead of 0.28. For a query like that 7.2.1 [calls the driver's own `first()`](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/core/src/main/scala/mongo4s/internal/FindQueryImpl.scala), while 2.0.0 opened a cursor with a limit of one document. Also within the margin of error.

### What if I need one document from the stream?

In [2.0.0 on cats-effect](https://github.com/Sendline-now/mongo4s/blob/v2.0.0/runtime/cats/src/main/scala/mongo4s/cats/AsyncToBridgeInstance.scala) I used `fromPublisher` from fs2. It cancels the subscription itself when the stream ends. In the `take(1)` test all 500 repeats went through, and no new open cursors were left. The server managed to send 32 MB.

That's about 63 KB for one event of 240 bytes. By the time `take(1)` kicked in, the subscriber had already asked the driver for 256 documents.

In [7.2.1](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/runtime/cats/src/main/scala/mongo4s/cats/ChunkSubscriber.scala) the subscriber is my own, and `fs2.Stream.bracket` opens the subscription. The stream is over, the finalizer cancels it.

## How I beat mongo4cats by a gigabyte and lost because of one millisecond

On mongo4s 2.0.0, reading 100,000 events takes 157 ms and 189 MB of allocations. The October code on mongo4cats 0.8.0 does it in 529 ms and 1.47 GB. Three times faster, with over a gigabyte less. Time to go home?

Except that my MongoDB is on the same machine, within arm's reach. In production the database usually doesn't sit next to the service. I put a proxy between them that adds one millisecond to every trip to the database.

| Build | Directly | Through a proxy, +1 ms |
|---|---:|---:|
| October code on mongo4cats 0.8.0 | 529 ± 21 ms | 496 ± 19 ms |
| mongo4s 2.0.0 | 157 ± 2 ms | **568 ± 1 ms** |

I added one millisecond and lost to code that turns every document into a JSON string and parses it right back. That code didn't notice the millisecond at all.

Maybe my library goes to the database more often? By default the subscriber in mongo4s 2.0.0 asked for 256 documents at a time. For each next batch the driver sends a `getMore` command. That makes 390 of them per collection, both directly and through the proxy.

And the October code on mongo4cats 0.8.0? Directly, around two thousand. Through the proxy, about 340.

So through the proxy it goes to the database almost as many times, every trip costs a millisecond, and it doesn't care. Counting how many times the driver sends `getMore` isn't enough. You also have to look at **the moment** it does so.

`fromPublisher` from fs2 asks for the next 256 documents when the previous ones have been taken. While `getMore` travels to the database and back, there's nothing to read.

mongo4cats 0.8.0 keeps a buffer of 1,024 documents and asks for one more for each one read. The next batch is already on its way while the stream is finishing the previous one. And the longer it travels, the more documents the stream has time to request for the next one. That's why there are fewer batches through the proxy, but larger ones.

What if I throw the repositories, circe and the JSON parsing out of the test? Let the subscriber just hand over `org.bson.BsonDocument` instances and the reader count them. Will mongo4cats get the next batch in time when the reader has nothing at all to do?

All subscribers have the same query and the same codec. In one run I counted the `getMore` calls and looked at how many documents the reader hadn't gotten to yet at the start of each request. The time I measured separately, in JMH.

| Subscriber | `getMore`, direct | Unread documents, on average | Time, direct | Time, proxy +1 ms |
|---|---:|---:|---:|---:|
| mongo4cats 0.8.0 | 193 | 460 | 123 ms ±1% | 322 ms ±4% |
| mongo4s 2.0.0, batches of 256 | 390 | 0 | 162 ms ±2% | 590 ms ±4% |
| mongo4s 2.0.0, batches of 1,024 | 97 | 0 | 103 ms ±3% | 214 ms ±1% |

Same mongo4cats subscriber, same collection. Once I stripped out the repository and just counted BSON documents, the number of `getMore` calls on localhost dropped from roughly 2,000 to 193.

With a batch of 256, my library sent `getMore` **all 390 times** when there was already nothing left to read. The farther away the database, the more that politeness costs.

mongo4cats always had a reserve, 460 documents on average. But through the proxy it lost 200 ms as well. Nobody builds an `Event` from the document here, and the reserve runs out in about half a millisecond. The next batch is still on its way.

The October code, though, spends about 4 µs on each document. I added the same amount of work to the test and averaged the time over five passes.

| Subscriber, 4 µs per document | Directly | Through a proxy, +1 ms |
|---|---:|---:|
| mongo4cats 0.8.0 | 512 ms | 521 ms |
| mongo4s 2.0.0, batches of 256 | 641 ms | 1,043 ms |

Now the reserve is enough. While the reader is busy, the next batch has time to arrive.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="24-mb/prefetch-dark.svg">
  <img src="24-mb/prefetch-light.svg" width="739" height="422" alt="When the subscriber asks MongoDB for the next batch of documents: mongo4s 2.0.0 sends getMore with an empty buffer and the reader waits, mongo4cats 0.8.0 sends it while 771 documents on average are still unread">
</picture>

The 460 figure was for a reader that just counted documents on localhost. With 4 µs of work per document and 1 ms of added latency per round trip, the reader still had 771 documents to get through, on average, when the driver sent `getMore`. That bought it about 3 ms. Plenty of time.

Now for the batch of 1,024. There's nothing left to read at the start of `getMore` here too, all 97 times. And yet through the proxy, with no extra work, it took 214 ms against 322 for mongo4cats. It has to wait every time, but there are four times fewer waits than with a batch of 256.

So you can ask ahead, or you can simply go less often. I took the second path.

On December 17 the service was still on mongo4s 7.1.0, with a fixed batch size. I made `RsBridgeConfig.bufferSize` a JMH parameter and ran the test with four buffer sizes. There's no proxy here.

| Buffer | Time | Bytes allocated | `getMore` |
|---:|---:|---:|---:|
| 256 | 156 ms | 164 MB | 390 |
| 1,024 | 95 ms | 156 MB | 97 |
| 4,096 | 81 ms | 149 MB | 24 |
| 16,384 | 76 ms | 149 MB | 6 |

I measured time and allocations on 7.1.0 and checked the `getMore` counts separately with the fixed-size subscriber from 2.0.0.

From 256 to 1,024 the time dropped by a factor of 1.6. After that the buffer grew another 16-fold and saved 19 ms.

So set the default to 4,096 and close the ticket? What about `take(1)`?

On cats-effect the mongo4s subscriber asks the driver for the whole buffer at once. When the buffer fills up or the source ends, the subscriber gives the data to fs2 as one chunk. With a default of 4,096, `take(1)` on a large collection would read four thousand documents for the sake of one.

### How big should the second batch be?

On the first `request(n)` the subscriber has no idea what you're going to do with the stream. But if fs2 has asked for a second chunk, the first one wasn't enough for you.

In mongo4s 7.2.1 fs2 still gets chunks of 256 documents. But now [`GrowingDemandPublisher`](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/core/src/main/scala/mongo4s/internal/GrowingDemandPublisher.scala) stands between the subscriber and the driver.

The first time it asks the driver for 256 documents. If more are needed, it asks for 512. Then 1,024, 2,048 and so on up to 4,096.

As far as fs2 is concerned, it's still getting 256 documents at a time.

In an [integration test](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/it/src/test/scala/mongo4s/it/stream/RuntimeStreamBatchingItSpec.scala) on 20,000 documents, a `com.mongodb.event.CommandListener` records the `batchSize` with which the driver sends `find` and `getMore`. The sequence is the same on all four runtimes.

```text
take(1)    find(256)
all 20,000 find(256)
           getMore(512)
           getMore(1024)
           getMore(2048)
           getMore(4096) × 4
```

Eight trips to MongoDB instead of 79 with a fixed batch of 256. And `take(1)` still makes no second trip, just as before.

7.2.1 still doesn't ask for anything ahead of time. It requests the next batch when the previous one has been taken completely, and on every `getMore` the stream waits for the database. mongo4cats 0.8.0 is smarter here.

Fewer trips are paid for in memory: the buffer can now hold up to 4,096 documents.

Batch sizes in mongo4s are set by `RsBridgeConfig`. Want to keep the first batch as it is and then ramp up to 16,384?

```scala
given RsBridgeConfig = RsBridgeConfig.default.withBufferSize(256, growingTo = 16384)
```

And `withBufferSize(256)` without the second argument fixes the batch size at 256. Change streams and tailable cursors don't use this doubling scheme.

`RsBridgeConfig` counts documents, not bytes. 4,096 of my events are about a megabyte of BSON. But 4,096 documents of 100 KiB are 400 MiB. They will arrive in parts, since MongoDB puts [no more than 16 MiB](https://www.mongodb.com/docs/manual/reference/command/getMore/) into one response. But if the stream reads slowly, all of them can pile up in the buffer. For large documents, set `growingTo` lower.

### Where 363 `getMore` calls went

By my calculations, 100,000 events need one `find` and 27 `getMore` calls. The counter came to the same number. There used to be 390.

| Build | Directly | Through a proxy, +1 ms |
|---|---:|---:|
| October code on mongo4cats 0.8.0 | 529 ms | 496 ms |
| mongo4s 2.0.0 | 157 ms | 568 ms |
| mongo4s 7.2.1 | **76 ms** | **108 ms** |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="24-mb/stream-100k-dark.svg">
  <img src="24-mb/stream-100k-light.svg" width="739" height="449" alt="A stream of 100,000 events: from 9.8 GB of allocations on the in-house library to 141 MB on mongo4s 7.2.1">
</picture>

On a batch of a thousand events I was looking for a difference in hundredths of a millisecond. On the full collection, on localhost, 7.2.1 was twice as fast as 2.0.0. Add 1 ms per round trip and it was five times as fast. Allocations went down by a quarter.

`take(1)` didn't get any more expensive. It came to 2.13 ms per repeat on 2.0.0 and 2.10 ms on 7.2.1. In both cases the server sent 32 MB over 500 queries. Not a single `getMore`. No new open cursors were left after the test.

### What if both libraries catch the errors?

On localhost, mongo4s 7.2.1 reads the collection seven times as fast as the October code on mongo4cats 0.8.0 and allocates a tenth of the memory. But the comparison isn't entirely fair. The October code runs every document through JSON to handle errors, while the read on mongo4s is strict.

And a JSON string isn't even needed for that. This is how I'd write `findAll` today if I'd stayed on mongo4cats. `docCollection` is the same `MongoCollection[F, Document]`.

```scala
private val decoder = deriveJsonBsonValueDecoder[Event]

def findAll: fs2.Stream[F, Event] =
  docCollection.find.projection(Projection.excludeId).stream.flatMap { doc =>
    decoder.decode(BsonValue.document(doc)) match
      case Right(event) => fs2.Stream.emit(event)
      case Left(errors) =>
        fs2.Stream.eval(
          logging.error("Skip event when findAll", errors)
        ) >> fs2.Stream.empty
  }
```

`deriveJsonBsonValueDecoder` from `mongo4cats-circe` takes the same `io.circe.Decoder[Event]`. mongo4cats had `BsonValueDecoder` in 2023 too, but before 0.8.0 its `decode` returned an `Option`. You can skip a document that way, but the log won't say what was wrong with it. In 0.8.0 it returns an `Either` with the error.

I took a thousand events and wrote the string `"soon"` into `starts_at` of the five hundredth. For this experiment only, I left the `Either` in the stream, so I could also count the events that wouldn't make it to the cache. I sorted all five queries by `id`, so the document with `"soon"` in `starts_at` was always number 500.

| How we read | What the stream read |
|---|---|
| mongo4cats 0.8.0, strict read | not a single event, an error |
| mongo4s 7.2.1, strict read | 256 events, an error |
| mongo4cats 0.8.0, `toJson` and `decode` | 999 events and one `Left` |
| mongo4cats 0.8.0, `BsonValueDecoder` | 999 events and one `Left` |
| mongo4s 7.2.1, `.attempting` | 999 events and one `Left` |

The five hundredth event is the broken one. Then why did the stream return nothing at all in one case, and only 256 in the other?

In a strict read the driver decodes a batch as a whole. mongo4cats asked for 1,024 documents at once, and the broken one landed in the very first batch. With mongo4s the first 256 had time to reach the stream. In the second batch there were 243 more perfectly good events before the broken document. Not one of them made it.

And if the stream updates a live cache along the way, those 256 events are already there. A failed stream doesn't clean up after itself. It's safer to build a new snapshot on the side and swap it in once the read has reached the end.

Now the same on a hundred thousand, with no broken ones.

| How we read | Time | Bytes allocated |
|---|---:|---:|
| mongo4cats 0.8.0, `toJson` and `decode` | 525 ± 13 ms | 1,485 MB |
| mongo4cats 0.8.0, `BsonValueDecoder` | 203 ± 3 ms | 1,222 MB |
| mongo4s 7.2.1, `.attempting` and `flatMap` | 126 ± 1 ms | 333 MB |
| mongo4s 7.2.1, `.attempting` only | 126 ± 1 ms | 292 MB |
| mongo4s 7.2.1, strict read | 81 ± 3 ms | 141 MB |

This is a separate run, so the October code shows 525 ms here and not 529.

`.attempting` isn't free. For the ability to skip a broken document mongo4s charges about 44 ms and 151 MB per hundred thousand events. Another 41 MB goes to my `flatMap`, which takes the `Either` apart.

What held mongo4cats 0.8.0 back the most was my own code. Without the JSON string it reads 2.6 times as fast. With `.attempting` and the same kind of `flatMap`, mongo4s is another 1.6 times as fast and allocates 3.7 times less memory.

The queries here are still slightly different, though. On mongo4cats I excluded `_id` with a projection everywhere, and on mongo4s I fetched the whole document. Remove the extra field, you would think, and mongo4s gets even faster.

I removed `_id`. It saved 13 MB of allocations. **It cost 13 ms.**

According to `explain("executionStats")`, MongoDB took 9 ms to scan the collection and 26 ms to do the same scan with `_id` projected out. This is server time only. Sending the documents to the client isn't included.

Here are all three variants side by side. It's a separate run again, and everything in it came out slightly slower.

| How we read | Time | Bytes allocated |
|---|---:|---:|
| mongo4s 7.2.1, `.attempting` and `flatMap`, with `_id` | 141 ± 4 ms | 333 MB |
| mongo4s 7.2.1, `.attempting` and `flatMap`, without `_id` | 154 ± 5 ms | 320 MB |
| mongo4cats 0.8.0, `BsonValueDecoder` and `flatMap`, without `_id` | 212 ± 11 ms | 1,220 MB |

In the last two rows the projection is the same, and both libraries can skip broken documents. What's left is a factor of 1.4 in time and 3.8 in allocations.

### So where did the 10 GB go?

Here are those two commits twelve days apart, the October code on mongo4cats 0.8.0, and the current build. Full reads only, the same 24 MB.

| Build | Time | Bytes allocated |
|---|---:|---:|
| October 24, 2025 · circe, through JSON | 3.01 s | 2.49 GB |
| November 5, 2025 · medeia and `toSnakeCase` | 4.36 s | **9.84 GB** |
| October code on mongo4cats 0.8.0 | 529 ms | 1.47 GB |
| December 2026 · mongo4s 7.2.1 | **76 ms** | **141 MB** |

I could put "70× reduction in bytes allocated" in the README. All I have to do is pick November 5 as my starting point.

Go back twelve days and I'm down to 18×. Upgrade mongo4cats to 0.8.0 and I'm down to 10×.

Now let both sides skip bad documents and give them the same projection. With `BsonValueDecoder`, mongo4cats takes 212 ms and allocates 1,220 MB. With `.attempting` and the same `flatMap`, mongo4s takes 154 ms and allocates 320 MB. There goes my 70×. I'm down to 3.8×.

The speedup goes from 57× to 39× to 7× to 1.4×. Every time I fix my old code, the ad for mongo4s gets worse.

## When I'd stick with mongo4cats

In every build since 2023, finding one event by ID took from 0.26 to 0.34 ms. If that's your main query and you're happy with mongo4cats, I wouldn't rewrite repositories for those hundredths of a millisecond.

But here is what you can check in your own code after this story.

- **Need one document? Use `find(...).first`.** Only fs2 knows about `take(1)`, while `first` tells the driver right away that one document is needed.
- **Check your version of mongo4cats.** If you're already on Scala 3.9, try 0.8.0. On 0.7.18, the last version of the 0.7 branch, my October code read the whole collection in 3.06 s. On 0.8.0 it took 529 ms. The new subscriber no longer has a hundred thousand `unsafeRunSync` calls, and after 500 repeats of `take(1)` there were no new open cursors. If you catch decoding errors through `toJson`, as I did, replace it with `BsonValueDecoder`.
- **Put a broken document into a test collection.** If the cache can be warmed up without it, check that the error reached the log and the next event reached the cache. If you can't lose records, the query has to fail. Logs like these later show which codecs need fixing.
- **Check that a filter finds a document that exists.** Write a `SourceLink` with a known `sourceId` and find it through the repository. A test that says "nothing was found for an unknown ID" passes with `"soruce_id"` too.
- **Pass an empty list to `in`.** How many documents does MongoDB read for it?
- **Look at when `getMore` is sent, and how many times.** Does the stream have nothing to read while the next batch is on its way? Ask for it ahead of time, or take a bigger batch.
- **Try adding a millisecond of latency.** A proxy is enough. On localhost my library looked great.

`Event` has 13 fields, not counting nested ones. You can find out how they are spelled in MongoDB 13 times, when the codec is created. Or you can do it 1.3 million times, in one cache warm-up.

`startsAt`, by the way, is still spelled `starts_at`.

Huge thanks to the authors of [mongo4cats](https://github.com/Kirill5k/mongo4cats), [cats-effect](https://github.com/typelevel/cats-effect), [fs2](https://github.com/typelevel/fs2), [circe](https://github.com/circe/circe), [medeia](https://github.com/medeia/medeia) and the [MongoDB driver](https://github.com/mongodb/mongo-java-driver). I use the results of their work every day. [mongo4s](https://github.com/Sendline-now/mongo4s) is my way of returning the favor.

<details>
<summary>How I measured, and what these figures can tell you</summary>

- Intel Core i7-13700KF, Ubuntu 24.04 in WSL 2, JDK 25, G1. MongoDB 8.0.40 in Docker, a single node with no replica set, with four CPU threads of its own, the rest for the JVM.
- The JMH forks ran with `-Xms2g -Xmx2g`. I ran the `take(1)` test in a separate JVM with `-Xms1g -Xmx1g`.
- The September 2026 service used medeia 2.0.2. The corresponding benchmark build used medeia 1.0.10.
- JMH runs one thread and two forks. Each has five warm-up iterations of 2 s and five measurements of 3 s. The test with the subscribers has shorter iterations, 1 and 2 s. The ± next to an average is half the width of the 99.9% confidence interval. Allocations are `gc.alloc.rate.norm`, the total memory the JVM allocated per operation.
- KB, MB and GB are decimal, KiB and MiB are binary.
- 24 MB is the documents together with `_id`. The mongo4cats repositories excluded it with a projection, the mongo4s ones read the whole document. With the projection, a stream on mongo4s 7.2.1 is 13–18 ms slower.
- Before testing each build I restored the collections from a copy, and each build compared the events it had read with the originals on every field except `startsAt`, which the write tests change. In a query for a thousand random IDs, `.distinct` left about 995 IDs on average for `Event` and 975 for `Participant`.
- I ran the full read a second time for all the builds. The strict read on mongo4cats 0.6.13 differed the most, 3.28 and 2.91 s. The post uses the first round everywhere.
- The harness has only the layer that works with MongoDB, not the whole service. I'd measured the service itself earlier, on a Mac with an M4 Max. That's where the November build allocated 10.37 GB. There, mongo4s 2.0.0 lost to mongo4cats 0.8.0 even without a proxy, 709 ms against 410.
- The proxy adds a millisecond to every trip to the database. I didn't measure a real network or concurrent queries.
- [The code of the harness, the data generator and the raw JMH results](https://github.com/Sendline-now/mongodb-scala-bench) are open. [The open benchmark on orders](https://github.com/Sendline-now/mongo4s/blob/4216511431cf1a84555a8c09e09ac835eb665c15/BENCHMARKS.md) was run on the same machine, but its model is different.

From build to build, Scala, the driver and the dependencies changed along with the libraries. I ran smaller experiments to tease those effects apart.

| What I compared | What it shows |
|---|---|
| `:+` and `ListBuffer` | the cost of copying a list |
| `toSnakeCase` and a precomputed `Map` | the cost of working out field names every time |
| `aggregateDirect` and `aggregate` through `BsonDocument` | the cost of an AST |
| the Java driver and mongo4s with the same `WireCodec` | two end-to-end reads with the same codec |
| `bufferSize` from 256 to 16,384 | the effect of the batch size |
| the same builds directly and through a proxy | the effect of the network |
| the builds from 2023 to 2026 | everything at once |

</details>

<details>
<summary>If you want to try mongo4s</summary>

mongo4s 7.2.1 needs Scala 3.9+ and JDK 17+. With Kyo you'll need JDK 25. For the mongo4s examples in this post, add three dependencies to `build.sbt`.

```scala
libraryDependencies ++= Seq(
  "now.sendline" %% "mongo4s-cats"         % "7.2.1",
  "now.sendline" %% "mongo4s-repositories" % "7.2.1",
  "now.sendline" %% "mongo4s-testkit"      % "7.2.1" % Test,
)
```

If you already have codecs on medeia, zio-bson or calypso, you can plug them in through [the matching module](https://github.com/Sendline-now/mongo4s/tree/v7.2.1/bson). The codec is chosen when the collection is opened.

In four months mongo4s has had seven major versions. Yes, I noticed too. In the sixth, for example, the artifact coordinates changed and the code stayed the same as in 5.1.1. Compatibility within a major version is checked in CI with MiMa. The exceptions and the migration steps are collected in [COMPATIBILITY.md](https://github.com/Sendline-now/mongo4s/blob/v7.2.1/COMPATIBILITY.md).

If your `build.sbt` still has the old `org.mongo4s`, check your dependencies. To sbt, `org.mongo4s` and `now.sendline` are two different organizations. That way you can get two jars with the very same classes on the classpath and learn a lot about the order they are loaded in.

[errand4s](/errand4s/) keeps background jobs and a transactional outbox in MongoDB. [testkit4s](/testkit4s/) starts a real MongoDB for integration tests.

[Documentation](/mongo4s/) · [Code (Apache 2.0)](https://github.com/Sendline-now/mongo4s) · [Benchmarks](/mongo4s/benchmarks/) · [The other Sendline libraries](/)

If mongo4s behaves oddly with your data, [open an issue](https://github.com/Sendline-now/mongo4s/issues).

</details>
