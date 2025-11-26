const { prodConsumer } = require("../consumers/proProduction");


const startProductionConsumer = async (req,res)=>{
    try {
        const { key } = req.query;
        const result = await prodConsumer(key);

        console.log("Final Prod Video Array ",result);

        res.status(200).json({
            msg:"success",
            videos: result
        })
    } catch (error) {
        console.log(error);
    }
}

module.exports={
    startProductionConsumer
}