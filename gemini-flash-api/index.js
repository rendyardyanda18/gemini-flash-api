const express = require('express');
const dotenv = require('dotenv')
const multer = require('multer')
const fs = require('fs')
const path = require('path')
const {GoogleGenerativeAI} = require('@google/generative-ai')

dotenv.config()
const app = express();
app.use(express.json())

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
const model = genAI.getGenerativeModel({
    model: 'models/gemini-2.0-flash',
    generationConfig: {
        temperature:0.5, 
    }
})

const upload = multer({dest: 'uploads/'})

const PORT = 3000


app.post('/generate-text', async (req,res)=>{
    const { prompt } = req.body

    try{
        const result = await model.generateContent(prompt)
        const response = await result.response
        res.json({ output: response.text() })
    }catch (error){
        res.tatus(500).json({ error: error.message});
    }
})

// Converts local file information to a GoogleGenerativeAI.Part object.
function imageToGenerativePart(filePath) {
  const mimeType = path.extname(filePath) === '.png' ? 'image/png' : 'image/jpeg';
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
      mimeType
    },
  };
}

app.post('/generate-from-image', upload.single('image'), async (req,res) =>{     
    const prompt = req.body.prompt || 'Describe the image';
    const imagePath = req.file.path;

    try {
        const image = imageToGenerativePart(imagePath);
        const result = await model.generateContent([prompt, image]);
        const response = await result.response;
        res.json({ output: response.text() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    } finally {
        // Clean up the uploaded file
        if (imagePath) {
            fs.unlinkSync(imagePath);
        }
    }
})


app.post('/generate-from-document', upload.single('document'), async (req,res) =>{
    const filePath = req.file.path;
    const buffer = fs.readFileSync(filePath);
    const base64Data = buffer.toString('base64');
    const mimeType = req.file.mimetype;

    try {
        const documentPart = {
            inlineData: {data: base64Data, mimeType}
        };

        const result = await model.generateContent(['Analyze this document:', documentPart]);
        const response = await result.response;
        res.json({output: response.text()});
    } catch (error) {
        res.status(500).json({error: error.message});
    } finally {
            fs.unlinkSync(filePath);
    }    
});

// dari slide
// app.post('/generate-from-audio', upload.single('audio'), async (req,res) =>{
//     const audioBuffer = fs.readFileSync(req.file.path);
//     const base64Audio = audioBuffer.toString('base64');
//     const audioPart = {
//         inlineData: {
//             data: base64Audio,
//             mimeType: req.file.mimetype
//         }
//     };  

//     try{
//         const result = await model.generateContent(['Transcribe or analyze the folowing audio:', audioPart
//         ]);
//         const response = await result.response;
//         res.json({output: response.text()});
//     } catch (err){
//         res.status(500).json({error: err.message});
//         } finally {
//             fs.unlinkSync(req.file.path);   
//     }
// });

app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
    const audioPath = req.file.path
    const buffer = fs.readFileSync(audioPath)
    const base64Audio = buffer.toString('base64')
    const mimeType = req.file.mimetype
    
    try{
        const audioPart = {
        inlineData: {
            data: base64Audio,
            mimeType: mimeType,
        }
    }

        const result = await model.generateContent(['Transcribe or analyze the following audio:', audioPart,])
        
        const response = await result.response.text()
        
        res.json({output: response})
    }catch (error){
        res.status(500).json({error: error.message})
    }
});
app.listen(PORT, () =>{
    console.log(`Server is running on port ${PORT}`)
})