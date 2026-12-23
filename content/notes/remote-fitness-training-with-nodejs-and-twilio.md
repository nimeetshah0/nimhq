---
title: "How to add Remote Fitness Training capability to your app using NodeJS"
date: "2020-06-08"
summary: "Building one-to-many remote fitness classes with Twilio Video and Node.js — room creation, tokens, and subscriber rules so trainees only see the trainer."
tags: [nodejs, javascript, twilio]
originalUrl: "https://nimeetshah.medium.com/how-to-add-remote-fitness-training-capability-to-your-app-using-nodejs-94db34d6b8db"
---

## What’s the business need?

Remote fitness training is the logical next step in the evolution of the fitness industry. Even more so with the COVID-19 pandemic that has engulfed the world. Gyms and fitness studios are one of the hardest hit businesses. Doubly so because people need continuity when it comes to working out and if this continuity breaks, it becomes very difficult to motivate oneself to start going to the gym again.

In such times, the importance of remote training is growing more and more everyday. Fitness trainers and gyms who provide remote training can ensure continuity to their clients. This continuity can translate into revenue for the gym in these uncertain times and even after things go back to normal.

## Technical challenges and a solution

Remote training is essentially a video conferencing functionality in disguise. There are a few subtle differences though which I will highlight later.

Launching a video conferencing service is marred with multiple challenges. Not only from the coding front, but infrastructure and hosting front too.

Calculating the amount of resources needed to run a smooth video call is not a trivial task. It’s filled with so many unknowns like Network Latency, ISP bandwidth, geographical location of the participants to name a few.

Considering all the challenges, it becomes obvious that having a third party service that handles all of these is desirable.

Enter [Twilio Video Conferencing](https://www.twilio.com/video).

Twilio provides the infrastructure needed to host and run one on one or group video calls. This takes the headache off of us to build and manage the service. All we need to do now is to start and stop a Twilio video call on demand and manage the participants.

## Twilio pricing

The biggest advantage of using Twilio is their pay-as-you-go pricing model. We do not pay if nobody uses our service. This is in contrast to hosting your own video calling service where you end up paying a fixed instance cost even if no one is using the service.

Twilio offers different prices for one-on-one and group calls. Depending on your need, you can create the type of room and Twilio will calculate the pricing for it. See [Twilio Video pricing](https://www.twilio.com/video/pricing) for details.

## Alright, how do we do it?

Before we dive into the code, let’s take a look at the flow first.

Here’s a list of steps that should take place when a fitness trainer wants to start a remote training session.

1. Trainer clicks on the “Start session” button.
2. Pass the request to your backend.
3. Generate a random room number and save it in your database against this class.
4. Create a Twilio room. Select the type of room based on the number of participants expected in the call. Name of the room should be the random number generated in the step above.
5. Create a token for the trainer so that he/she can join the room.
6. Pass the token to your client.
7. Client connects to the room using the token.
8. Wait for the other participants to join.

Here’s a list of steps that should take place when a trainee wants to join a remote training session.

1. Trainee taps on the “Join class” button in the app.
2. Request is sent to your backend.
3. Check your DB to find out if a room is created for this class. This room is created in Step# 3 in the list above.
4. If room exists, check whether this room (call) is ongoing at Twilio. Twilio provides APIs for this.
5. If the room (call) is ongoing, create a token for the trainee so that they can join this room.
6. Pass the token to the client.
7. Client connects to the room using the token received.

## Let’s dive into the code

### Install Twilio

We need to install the Twilio helper libraries for the server and the client.

```bash
npm install twilio
npm install twilio-video
```

### Create Twilio room

We use the helper library installed above to create Twilio room. Here’s the GitHub gist for it:

```js
const {
  jwt: { AccessToken },
} = require("twilio");
const client = require("twilio")(
  config.TWILIO_ACCOUNT_SID,
  config.TWILIO_AUTH_TOKEN,
);

// Generate a random room number
let room = Math.random().toString().slice(2, 11);

// Check if twilio room is already in progress
// We do this to make sure we don't create the same room twice.
let twilioRoom = null;
try {
  twilioRoom = await client.video.rooms(room).fetch();
} catch (err) {
  // Room does not exist
  config.logger.info("ROOM DOES NOT EXIST ON TWILIO. CREATING...");
}

if (!twilioRoom) {
  // Create twilio room
  twilioRoom = await client.video.rooms.create({ uniqueName: room });
  if (twilioRoom) {
    config.logger.info("TWILIO ROOM CREATED");
  }
}

// Create an access token which we will sign and return to the client,
// containing the grant we just created.
const token = new AccessToken(
  config.TWILIO_ACCOUNT_SID,
  config.TWILIO_API_KEY,
  config.TWILIO_API_SECRET,
  { ttl: config.MAX_ALLOWED_SESSION_DURATION },
);

// Assign an identity to the token.
// This is a unique ID for the person that will join this room using this token
token.identity = trainer.ID;

// Grant the access token Twilio Video capabilities.
const grant = new VideoGrant({
  room: room,
});

token.addGrant(grant);

// Serialize the token and send it to the client
res.json({
  token: token.toJwt(),
  room: room,
});
```

You see `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` in the gist above. These values can be found on [your Twilio account settings page](https://www.twilio.com/console/video/dev-tools/api-keys).

More details can be found in [Twilio's JavaScript authentication guide](https://www.twilio.com/docs/video/javascript-getting-started#2-get-an-api-key).

### Connect to Twilio room

Now that we have created a Twilio room, let’s look at how we connect to it. Here we use the `twilio-video` helper library.

The helper library provides us a straight forward method to connect to a room. See GitHub gist for it below:

```js
const { connect } = require("twilio-video");

connect("$TOKEN", { name: "existing-room" }).then(
  (room) => {
    console.log(`Successfully joined a Room: ${room}`);
    room.on("participantConnected", (participant) => {
      console.log(`A remote Participant connected: ${participant}`);
    });
  },
  (error) => {
    console.error(`Unable to connect to Room: ${error.message}`);
  },
);
```

`$TOKEN` is the token that we passed from our backend to the client.

Once we have connected the trainer to the room, we wait for the trainees to join.

### Connect trainee to Twilio room

Now that we have connected the trainer to the room, its time to connect the trainee.

```js
const room = DB.roomNumber;

// Check if twilio room is already in progress
let twilioRoom = null;
try {
  twilioRoom = await client.video.rooms(room).fetch();
} catch (err) {
  // Room does not exist
  config.winston.info("ROOM DOES NOT EXIST ON TWILIO");
  this.status = 200;
  this.body = {
    msg: "Class has not started yet",
    err: true,
  };
  return;
}

// Twilio room is in progress, create token and send to client for connecting
// Create an access token which we will sign and return to the client,
// containing the grant we just created.
const token = new AccessToken(
  config.twilio.ACCOUNT_SID,
  config.twilio.API_KEY,
  config.twilio.API_SECRET,
  { ttl: config.twilio.MAX_ALLOWED_SESSION_DURATION },
);

// Assign the generated identity to the token.
token.identity = trainee.ID;

// Grant the access token Twilio Video capabilities.
const grant = new VideoGrant({
  room: room,
});

token.addGrant(grant);

// Serialize the token to a JWT string.
this.status = 200;
this.body = {
  token: token.toJwt(),
  room: room,
};
```

Here we are checking if the room already exists in Twilio. This check is to make sure that the trainer is ready and waiting for the trainees.

Once we establish that the room is ready, we generate a token for the trainee and grant him/her access to this room.

We then send the token and the room name to the client.

The client can then connect to the room.

### Subscriptions

Here is where we differ from a generic video calling service. In a video calling service, each participant can see and hear all other participants.

In our case, a trainee is only interested in the feed of the trainer. Trainee does not care for other trainees in the room. Therefore, when we connect a trainee to the room, we make sure that he/she subscribes to the feed of the trainer only.

A trainer on the other hand, should be able to see and hear all trainees in the room. That makes it possible for the trainer to make sure everyone is following the routine correctly.

Fortunately, Twilio provides APIs to implement this.

### Subscribe to the trainer’s feed

We need to make sure that the trainee is subscribed to the trainer’s feed only. For that we have to stop Twilio from automatically subscribing a participant to all other participants when he/she enters the room.

Here’s a gist to do that. We do it when we connect a participant to the room.

```js
const { connect } = require("twilio-video");

connect($TOKEN, {
  automaticSubscription: false,
  name: "$ROOM",
});
```

`$TOKEN` and `$ROOM` are sent to us from the backend.

`automaticSubscription: false` flag makes sure that when a trainee joins the room, he/she is not subscribed to anyone's feed.

Once the trainee is in the room, we need to subscribe to the trainer’s feed. We do this from the backend. The following gist will help us do that:

```js
// Subscribe to trainer's feed
let result = await client.video
  .rooms(this.request.query.room)
  .participants.get(trainee.ID)
  .subscribeRules.update({
    rules: [{ type: "include", publisher: trainer.ID }],
  });
```

`trainee.ID` and `trainer.ID` are the identities we gave the participants when we created the token for them.

Now that we are subscribed to the trainer’s feed, each trainee will only see and hear the trainer. This also ensures privacy to all the trainees in the class.

And that’s it. We’re done. ✅

## Conclusion

Using a third party service like Twilio will make your life much easier when integrating video calling capabilities into your app. The features provided by Twilio will enable you to create use case specific video calling services like the one we just built now.
