---
title: "Three trees, one tree, no tree: why I wrote mongo4s"
description: "Moving a production service from mongo4cats to a Scala 3 MongoDB client that reads BSON straight into case classes: a fifth of the memory, and where it stops mattering."
author: Alexandr Oshlakov
date: 2026-12-18
libraries: mongo4s
---

# Three trees, one tree, no tree: why I wrote mongo4s

I ran [mongo4cats](https://github.com/Kirill5k/mongo4cats) on a busy production service, with its circe codecs. It is
a good library, and if you are on Scala 2 it is still the one to use. But every document we read took a long detour.
The driver parsed the bytes into its tree of BSON values. mongo4cats turned that into its own document. circe turned
that into JSON, and only then did a decoder build our case class. Writing did the same in reverse.

Three trees for every document, each living for microseconds and then becoming garbage. On a service that reads
thousands of documents per request, that garbage is what you see in the GC logs.

This post is about how I got from three trees to none, and about the place where it stops mattering.

## Step one: one tree instead of three

The first fix was a small repository layer of my own. Its codecs were [medeia](https://github.com/medeia/medeia),
which writes straight to the driver's `BsonDocument`, so circe, JSON and the second tree were gone. One tree is a lot
better than three, but it is still a tree, built and thrown away for every document.

## Step two: no tree

So I wrote [mongo4s](/mongo4s/), moved that service to it, and Sendline has run on it from the
start. Its default codec reads and writes the bytes directly. The rest of this post is how that works and what it is
worth.

## What the driver already gives you

The official Java driver has a streaming API, `BsonWriter` and `BsonReader`. You can write a codec against it by hand:

```scala
final case class Address(city: String, zip: String)

def encodeAddress(writer: BsonWriter, a: Address): Unit =
  writer.writeStartDocument()
  writer.writeString("city", a.city)
  writer.writeString("zip", a.zip)
  writer.writeEndDocument()

def decodeAddress(reader: BsonReader): Address =
  var city, zip = ""
  reader.readStartDocument()
  while reader.readBsonType() != BsonType.END_OF_DOCUMENT do
    reader.readName() match
      case "city" => city = reader.readString()
      case "zip"  => zip = reader.readString()
      case _      => reader.skipValue()
  reader.readEndDocument()
  Address(city, zip)
```

This is fast, and nobody wants to maintain it for forty fields. It also has a bug: if `zip` is missing from the
document, you silently get an empty string.

## Letting the compiler write it

In mongo4s the same thing is one clause:

```scala
import mongo4s.bson.direct.WireCodec

final case class Address(city: String, zip: String) derives WireCodec
final case class Person(id: String, name: String, age: Int, address: Address) derives WireCodec
```

The derivation uses Scala 3's `Mirror`. Encoding walks the fields and writes each one straight to the `BsonWriter`.
Decoding reads a name, looks up the field's position, decodes the value into an array slot, and builds the class at
the end. A slot that was never filled is an error that names the field, unless the field is an `Option` or has been
given a default.

`getDirectCollection` hands this codec to the driver, so a query reads the bytes from the socket straight into your
class.

## The numbers

First the codecs alone, with no server: a person of seven fields with an address, and an order of twelve fields with an
address and ten items. JMH, one thread, JDK 25:

| Codec | Read a person | Write a person | Read an order | Write an order |
| --- | ---: | ---: | ---: | ---: |
| Hand-written code | 0.34 µs | 0.26 µs | 2.01 µs | 1.68 µs |
| **mongo4s `WireCodec`** | **0.36 µs** | **0.29 µs** | **2.10 µs** | **1.98 µs** |
| calypso | 0.61 µs | 0.45 µs | 3.55 µs | 2.95 µs |
| medeia | 0.61 µs | 0.66 µs | 3.52 µs | 4.27 µs |
| zio-bson | 0.58 µs | 0.81 µs | 3.33 µs | 4.89 µs |
| mongo4cats + circe | 1.23 µs | 0.99 µs | 6.55 µs | 5.88 µs |
| mongo4cats + zio-json | 1.19 µs | 1.03 µs | 7.95 µs | 6.70 µs |

The derived codec is within 10% of the hand-written one. Against mongo4cats with circe it is 3.4 times as fast on the
person and three times as fast on the order.

The memory tells the story of the three steps best. The medeia row is close to what my repository layer did, medeia
through the driver's `BsonDocument`:

| Reading one order | Trees | Time | Memory |
| --- | ---: | ---: | ---: |
| mongo4cats + circe | 3 | 6.55 µs | 42.4 KB |
| medeia through a `BsonDocument` | 1 | 3.52 µs | 16.7 KB |
| mongo4s `WireCodec` | 0 | 2.10 µs | 7.5 KB |

Each step took away more than half of what was left: from 42 KB per order to 7.5 KB, under a fifth.

One note on fairness: the calypso, medeia and zio-bson rows go through mongo4s's own integrations, which build a
`BsonDocument` first. They show what the tree costs inside mongo4s, not the best each library can do elsewhere.

## Where the speedup disappears

A codec benchmark is not a database benchmark. Here are the same orders against a real MongoDB on the same machine,
both clients on cats-effect, with the plain Java driver and a hand-written codec as the floor:

| Operation | Plain Java driver | **mongo4s** | mongo4cats + circe |
| --- | ---: | ---: | ---: |
| Read one order by id | 0.14 ms | **0.20 ms** | 0.20 ms |
| Insert one order | 0.18 ms | **0.22 ms** | 0.22 ms |
| Read 100 orders | 0.44 ms | **0.51 ms** | 1.06 ms |
| Read 1,000 orders | 2.86 ms | **3.11 ms** | 8.89 ms |
| Insert 100 orders | 0.75 ms | **0.85 ms** | 1.41 ms |
| Memory to read 1,000 orders | 5.6 MB | **7.2 MB** | 46.9 MB |

For one document there is no difference, and the arithmetic says there could not be. Decoding an order takes about
2 µs with `WireCodec` and 6.5 µs with circe. The whole query takes about 200 µs. Saving four microseconds out of 200 is
invisible, and a real network makes the query slower still.

For many documents the picture changes. Reading 1,000 orders takes mongo4s about 10% longer than the bare driver, and
mongo4cats about three times as long, with six times the garbage.

To isolate the codec from everything else in the client, I ran one aggregation through mongo4s twice, with the same
derived codec: once straight from the bytes and once through a `BsonDocument`. At 10,000 small documents, skipping
the tree took the query from 15.2 ms to 10.4 ms and cut allocation from 27.2 MB to 11.7 MB. At ten documents the
results were within the noise.

So the rule I took from this: **if your service reads documents one at a time, do not change libraries for codec
speed.** If it loads large collections, streams results or runs big aggregations, the tree is a real cost, both in
time and in garbage. The service I moved was the second kind.

## It was not only the codec

Memory was the reason to start. Three other things made me want to leave rather than patch.

**Filters were strings.** In mongo4cats a filter is a field name and a value of any type:

```scala
Filter.eq("adress.city", "Berlin") // a typo: compiles, finds nothing
Filter.gte("age", "18")             // a string against a number: compiles, finds nothing
```

Both compile, and both quietly return nothing. Aggregations are built the same way, with `lookup`, `unwind` and
`count` taking field names as strings, so the bigger the pipeline, the more there is to get wrong. In mongo4s a field
is a path the compiler checks, and a stage is built from the same fields:

```scala
val age  = Field.of[Person, Int](_.age)
val city = Field.of[Person, String](_.address.city)

collection.find(age.gte(18) && city.equalTo("Berlin")).all // age.gte("18") does not compile
collection.aggregate[Person](Seq(Stage.matching(age.gte(18)), Stage.limit(10))).all
```

**Change streams.** In the version we ran, a mongo4cats stream asked the driver for every element at once and never
cancelled its subscription. Stopping a `watch` stream did not stop the change stream underneath, and a consumer that
fell behind blocked the driver's thread. mongo4cats 0.8.0, released in September 2026, bounds the demand and passes
cancellation on, so this is fixed there now. In mongo4s, change streams were written against those two rules from the
start.

## What Sendline uses

What kept the code on mongo4s is most of what Sendline's backend uses today, across about fifty collections:

- **Field paths checked by the compiler.** `Field.of[AccountDoc, Boolean](_.sizes.showOnProfile)` is built from a
  lambda, so renaming a field breaks the build instead of a query in production.
- **New fields without a migration.** With `withDecodeMissingAsDefault`, an old document reads with the new field's
  default value.
- **Transactions without a second API.** The session is a `using` parameter, so code that joins a transaction looks
  exactly like code that does not. mongo4cats has a second overload of every method that takes the session.
- **Tests without a database.** `FakeMongoCollection` runs the same filters and updates in memory, where mongo4cats
  starts an embedded MongoDB.
- **Leases and counters** built on conditional single-document writes, which is how Sendline keeps its writes
  consistent without transactions at all, and **change streams** that start at the server's own time, so no event
  falls between reading the state and watching it.

Upgrades have been quiet, too. Moving Sendline from mongo4s 6.3 to 7.1, which also took the driver from 5.15 to 5.17
for a security fix, changed no line of its code: all 1,709 tests passed, and the old and new builds gave the same
bytes in 5,840 answers.

## A regression no round-trip test can see

An early version had a hole. Types without a native wire codec fell back to a bridge that builds one `BsonValue` per
field. The fallback was meant for rare types, but it covered `Instant`, `UUID`, `ObjectId` and `BigDecimal`, which
sit in almost every real entity. The "no tree" path was quietly building small pieces of one.

Adding native codecs for them fixed it. Keeping them is the interesting part. The bridge produces exactly the same
bytes, so if someone removes a native codec by accident, every round-trip test still passes. Only the allocations grow.

So the test checks the structure instead of the behaviour: it asserts that the codec the compiler picked is the
native kind. If an optimisation does not change the result, a test of the result will not protect it.

## What you give up

- **Strictness.** A document that lost a required field fails to decode. I think that is right for entities, but it
  means you cannot read a partial projection with the entity's codec. `selectAs` reads one into a named tuple instead.
- **Nothing to inspect.** There is no tree to log or patch on the way through.
- **Scala 3 only.** mongo4s needs Scala 3.9 and JDK 17 or newer. There is no Scala 2 version, and on Scala 2
  mongo4cats is the better choice.

## Try it

```scala
libraryDependencies += "now.sendline" %% "mongo4s-cats" % "7.1.0"
```

There are modules for ZIO, Kyo and rapid too, and the database calls are the same on all four.

The [full benchmark report](/mongo4s/benchmarks/) has the error margins, the machine and a
script to reproduce the run. The numbers come from one desktop machine (i7-13700KF, WSL 2), so treat the ratios as a
guide and measure on your own data. If you get different results, or see something unfair in the comparison, please
[open an issue](https://github.com/Sendline-now/mongo4s/issues).
