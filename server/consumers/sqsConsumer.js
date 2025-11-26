const {
  ReceiveMessageCommand,
  DeleteMessageCommand,
} = require("@aws-sdk/client-sqs");
const client = require("../config/sqsClient");
const ecsClient = require("../config/ecsClient");

const { S3Event } = require("@aws-sdk/types");
const { RunTaskCommand } = require("@aws-sdk/client-ecs");

const sqsConsumer = async () => {
  try {
    const command = new ReceiveMessageCommand({
      QueueUrl: "https://sqs.ap-south-1.amazonaws.com/881605784981/mux-queue",
      MaxNumberOfMessages: 1,
      WaitTimeSeconds: 20,
    });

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
                "https://sqs.ap-south-1.amazonaws.com/881605784981/mux-queue",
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
          //spin up the container

          const runTaskCommand = new RunTaskCommand({
            taskDefinition:
              "arn:aws:ecs:ap-south-1:881605784981:task-definition/video-transcoder-mux:6",
            cluster:
              "arn:aws:ecs:ap-south-1:881605784981:cluster/enlightened-zebra-8miyqx",
            launchType: "FARGATE",
            networkConfiguration: {
              awsvpcConfiguration: {
                assignPublicIp: "ENABLED",
                securityGroups: ["sg-065e6f6c2ea4aa439"],
                subnets: [
                  "subnet-0bd72bb39459cba51",
                  "subnet-041a6e9dc8577123e",
                  "subnet-01ae3495337217092",
                ],
              },
            },
            overrides: {
              containerOverrides: [
                {
                  name: "video-transcoder",
                  environment: [
                    { name: "BucketName", value: bucket.name },
                    { name: "BucketKey", value: key },
                  ],
                },
              ],
            },
          });

          await ecsClient.send(runTaskCommand);
        }

        //delete the message from container

        await client.send(
          new DeleteMessageCommand({
            QueueUrl:
              "https://sqs.ap-south-1.amazonaws.com/881605784981/mux-queue",
            ReceiptHandle: message.ReceiptHandle,
          })
        );
      }
    }
  } catch (error) {
    console.log(error);
  }
};

module.exports = {
  sqsConsumer,
};
