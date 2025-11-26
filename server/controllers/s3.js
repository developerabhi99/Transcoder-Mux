const { PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const client = require("../config/s3Client");

const generatePresignedUrlController = async (req,res)=>{
    try {
        
        const fileName = `video-${Date.now()}`;
        const contentType = 'video/mp4';
        const url = await putVideoInS3Bucket(fileName,contentType);

        res.status(200).json({
            msg: 'presigned url generated',
            url : url
        });


    } catch (e) {
        res.status(500).json({
            error : e
        })
    }
}

const putVideoInS3Bucket = async (fileName,contentType)=>{
     const command = new PutObjectCommand({
        Bucket:`mux-bucket-abhijitshaw.dev`,
        Key:`uploads/videos/${fileName}.mp4`,
        ContentType:contentType
     });

     const url = await getSignedUrl(client,command,{expiresIn:3600});

     return url;
}

module.exports={
    generatePresignedUrlController
}