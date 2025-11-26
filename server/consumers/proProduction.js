const {
    ReceiveMessageCommand,
    DeleteMessageCommand,
  } = require("@aws-sdk/client-sqs");
  const client = require("../config/sqsClient");
  const ecsClient = require("../config/ecsClient");
  const s3Client = require("../config/s3Client");

  const {GetObjectCommand}=require('@aws-sdk/client-s3');
  
  const { S3Event } = require("@aws-sdk/types");
  const { RunTaskCommand } = require("@aws-sdk/client-ecs");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
  
  const prodConsumer = async (originalVideoKey) => {
    try {
         //const originalVideoKey = await getOriginalVideoKey();

      const command = new ReceiveMessageCommand({
        QueueUrl: "https://sqs.ap-south-1.amazonaws.com/881605784981/production-mux-queue",
        MaxNumberOfMessages: 1,
        WaitTimeSeconds: 20,
      });
      const finalProdVideo = [];
      let done = false;
      while (true) {
        const { Messages } = await client.send(command);
  
        if (!Messages) {
          console.log(`No message in queue `);
          continue;
        }
  
        for (const message of Messages) {
          const { MessageId, Body } = message;
          console.log(`Message Recieved`, { MessageId, Body });
          // validate the event
          const event = JSON.parse(Body);
  
          // Skip test events or any non-S3-event bodies
          if (
            !event.Records ||
            !Array.isArray(event.Records) ||
            event.Records.length === 0
          ) {
            console.log(
              "Skipping non-S3 event or test event:",
              event.Event || "Unknown"
            );
            continue;
          }
  
          // Now it's definitely a real S3 event
          const eventSource = event.Records[0].eventSource;
  
          if (eventSource !== "aws:s3") {
            console.log("Ignoring non-S3 event:", eventSource);
            await client.send(
                new DeleteMessageCommand({
                  QueueUrl:
                    "https://sqs.ap-south-1.amazonaws.com/881605784981/production-mux-queue",
                  ReceiptHandle: message.ReceiptHandle,
                })
              );
            continue;
          }
  
          console.log("It's an S3 event. Processing...");
  
          for (const record of event.Records) {
            const { s3 } = record;
            const {
              bucket,
              object: { key },
            } = s3;
  
            console.log(`Bucket is ${bucket.name} and key is ${key}`);

            console.log("Generating prod key based on original");
            const reqKey = [
              `transcodedvideo/360p/${originalVideoKey}`,
              `transcodedvideo/480p/${originalVideoKey}`,
              `transcodedvideo/720p/${originalVideoKey}`,
              `transcodedvideo/1080p/${originalVideoKey}`
            ]
            console.log("Generated prod key based on original",reqKey);
            if(!reqKey.includes(key)) continue;
            //get Signed URL here
            console.log("Generating signed Url");

            const getProdS3Command = new GetObjectCommand({
                Bucket:'production-mux-bucket',
                Key:key

            });

            const signedUrl = await getSignedUrl(s3Client,getProdS3Command);

            console.log(`Signed Url Generated for ${key}` ,signedUrl);

           
            let prodObject={
                "key":key,
                "url":signedUrl
    
            }
            finalProdVideo.push(prodObject);

            console.log(`Video Added to finalProdVideo for key ${key}`);

            //if(finalProdVideo.length == 1) return finalProdVideo;

          }
  
          //delete the message from container
  
          await client.send(
            new DeleteMessageCommand({
              QueueUrl:
                "https://sqs.ap-south-1.amazonaws.com/881605784981/production-mux-queue",
              ReceiptHandle: message.ReceiptHandle,
            })
          );
        }
        if(finalProdVideo.length == 4){
            done = true;
            break;    
        }
      }
      return finalProdVideo;
    } catch (error) {
      console.log(error);
    }
  };


  
  module.exports = {
    prodConsumer,
  };
  