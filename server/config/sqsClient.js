const {SQSClient} =  require('@aws-sdk/client-sqs');

const client = new SQSClient({
    region:'ap-south-1',
    credentials:{
        accessKeyId:process.env.accessKeyId,
        secretAccessKey:process.env.secretAccessKey
    }
});

module.exports=client;