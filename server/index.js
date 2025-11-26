const express = require('express');
const cors = require('cors');
const { generatePresignedUrlController } = require('./controllers/s3');
const { sqsConsumer } = require('./consumers/sqsConsumer');
const { startProductionConsumer } = require('./controllers/prodVideo');

const app = express();
const PORT = 5000;

app.use(cors({
    origin: '*'
}));
app.use(express.json());
(async () => {
    try {
        await sqsConsumer();
    } catch (err) {
        console.error("Fatal SQS startup error:", err);
    }
})();
app.get('/',(req,res)=>{
   res.status(200).json({
    msg: 'Welcome to transcoding'
   });
});

app.get('/getSignedUrl',generatePresignedUrlController);
app.get('/startConsumer',startProductionConsumer);
// app.get('/consumer',consumerController)

app.listen(PORT,()=>console.log(`Server running at ${PORT}`));
