const {ECSClient} = require('@aws-sdk/client-ecs');
const client = new ECSClient({
    region:'ap-south-1',
    credentials:{
        accessKeyId:process.env.accessKeyId,
        secretAccessKey:process.env.secretAccessKey
    }
});

module.exports=client;