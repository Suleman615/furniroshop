import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import crypto from 'crypto';

const bucketName = "furniro-shop";
const region = "us-west-2";
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

const s3 = new S3Client({
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
  region,
  signatureVersion: 'v4',
});

// single image upload 
async function generateUploadURL(req, res) {
  const keyName = crypto.randomBytes(16).toString('hex');
  try {
    const url = await getSignedUrl(s3, new PutObjectCommand({
      Bucket: bucketName,
      Key: keyName,
      ACL: 'bucket-owner-full-control'
    }), { expiresIn: 3600 })
    return res.json({ url });

  } catch (err) {
    console.error("Error generating upload URL", err);
    return res.status(500).json({ success: false, error: "Internal Server Error" });
  }
}



const uploadMultipleFiles = async (req, res) => {
  const { fileCount } = req.body;
  
  try {
    const urls = await Promise.all(
      Array(fileCount).fill().map(async () => {
        const keyName = crypto.randomBytes(16).toString('hex');
        const url = await getSignedUrl(
          s3,
          new PutObjectCommand({
            Bucket: bucketName,
            Key: keyName,
            ACL: 'bucket-owner-full-control'
          }),
          { expiresIn: 3600 }
        );
        return { url, key: keyName };
      })
    );
    
    res.json({ urls });
  } catch (err) {
    console.error("Error generating upload URLs:", err);
    res.status(500).json({ error: "Failed to generate upload URLs" });
  }
};

export {
  generateUploadURL,
  uploadMultipleFiles
}


