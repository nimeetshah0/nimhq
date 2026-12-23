---
title: "How to deploy your app on GCP"
date: "2020-10-28"
summary: "Step-by-step guide to deploying a single-page application client and Node.js API server to Google Cloud Platform with App Engine."
tags: [gcp, devops, single-page-applications]
originalUrl: "https://nimeetshah.medium.com/how-to-deploy-your-app-on-gcp-38e39f886ccd"
---

This article will list down the steps needed to deploy your SPA and the APIs to GCP and Firebase.

## Deploying the client

First we will look at how to deploy the client.

1. Run `npm run build` to build your app. This is the command most often used but please look at your `package.json` to see what the actual build command it.
2. Setup your `app.yaml` file. My file looks like this, you can use it for reference

   ```yaml
   env: standard
   runtime: nodejs10
   default_expiration: "14d"

   handlers:
     - url: /static
       static_dir: build/static
       secure: always

     - url: /(.*\.(json|ico))$
       static_files: build/\1
       upload: build/.*\.(json|ico)$
       secure: always

     - url: .*
       static_files: build/index.html
       upload: build/index.html
       expiration: "5s"
       secure: always
   ```

3. Get the `gcloud` SDK. See [the gcloud SDK installation guide](https://cloud.google.com/sdk/docs/install) for instructions for your OS.
4. Run the following command to setup the correct environment for GCP on your local machine

   ```bash
   gcloud init
   ```

5. Finally, deploy your app with the following command

   ```bash
   gcloud app deploy --appyaml=./app.yaml
   ```

   The above command assumes that your `app.yaml` file resides in the same directory that you're running the command from. If that is not the case, please provide the correct path to the file.

## Deploying the server

Let's deploy the server now. Most of the commands are same as that of the client.

1. Run `npm run build` to build your app. This is the command most often used but please look at your `package.json` to see what the actual build command it.
2. Setup your `app.yaml` file. My file looks like this, you can use it for reference

   ```yaml
   runtime: nodejs10
   service: api
   instance_class: F4
   automatic_scaling:
     min_instances: 1
     max_instances: 3
   ```

3. Finally, deploy your app with the following command

   ```bash
   gcloud app deploy --appyaml=./app.yaml
   ```

   The above command assumes that your `app.yaml` file resides in the same directory that you're running the command from. If that is not the case, please provide the correct path to the file.

---

And that's it.

That's all it takes to deploy your app on GCP.

The `gcloud` utility also provides a convenient command to browse your app -

```bash
gcloud app browse
```

You can also stream logs on your machine by running this command -

```bash
gcloud app logs tail -s api
```

where `api` is the name of your service.
