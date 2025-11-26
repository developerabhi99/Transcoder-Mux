const { GetObjectCommand, PutObjectCommand } = require("@aws-sdk/client-s3");
const {S3Client} = require('@aws-sdk/client-s3');
const ffmpeg = require("fluent-ffmpeg");

const fs = require('fs/promises');
const fsOld = require('fs');
const path = require('path');

const client = new S3Client({
    region:'ap-south-1',
    credentials:{
        accessKeyId:process.env.accessKeyId,
        secretAccessKey:process.env.secretAccessKey
    }
});
const BucketName = process.env.BucketName;
const BucketKey = process.env.BucketKey;
// const BucketName = 'mux-bucket-abhijitshaw.dev';
// const BucketKey = 'uploads/videos/video-1763707527130.mp4';

const RESOLUTIONS = [
    {name:"360p",width:480,height:360},
    {name:"480p",width:858,height:380},
    {name:"720p",width:1280,height:720},
    {name:"1080p",width:1920,height:1080},
];
const init = async ()=>{

    try {
        console.log("Job started");
        // download the video
    
const command = new GetObjectCommand({
    Bucket:BucketName,
    Key:BucketKey
});

console.log("Downloading .............");
const result = await client.send(command);

const originalFilePath = 'videos/original-video.mp4';


await fs.writeFile(originalFilePath,result.Body);

const originalVideoPath = path.resolve(originalFilePath);

console.log("Completed file path ",originalVideoPath);

// transcode the video

console.log("Video transcoding started .....");
const promises = RESOLUTIONS.map(resolution => {
    //const output = `transcodedvideo/video-${Date.now()}-${resolution.name}.mp4`;
    const output = `transcodedvideo/${resolution.name}/${BucketKey}`;

   // uploads/videos/video-1763707527130.mp4
    

    return new Promise((resolve)=>{
        ffmpeg(originalVideoPath)
        .output(output)
        .withVideoCodec("libx264")
        .withAudioCodec("aac")
        .withSize(`${resolution.width}x${resolution.height}`)
        .on('end',async ()=>{
             const originalFilePathTrans = `${output}`;
        //    // transcodedvideo/480p/uploads/videos/

        //     await fs.writeFile(originalFilePathTrans,output);
            const fileStream = fsOld.createReadStream(output);
            const putCommand = new PutObjectCommand({
                Bucket:'production-mux-bucket',
                Key:originalFilePathTrans,
                ContentType:'video/mp4',
                Body: fileStream

            })
            await client.send(putCommand);
            console.log(`uploaded ${output}`)
            resolve();
        })
        .format("mp4")
        .run();
    });
  
});
// //upload the video
// const videofiles = await Promise.all(promises);

await Promise.all(promises);

console.log("Transcoding completed and uploaded to S3....");
    } catch (error) {
        console.log(error);
    }

}

init().finally(()=>process.exit(0));
// init();







