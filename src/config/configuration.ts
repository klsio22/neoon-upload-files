export default function configuration() {
  return {
    port: Number.parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    aws: {
      region: process.env.AWS_REGION || 'us-east-1',
      s3Bucket: process.env.AWS_S3_BUCKET || 'driver-files-neoon-qbcore-v1',
    },
    storage: {
      localPath: process.env.LOCAL_RESOURCES_PATH || './resources',
      maxFileSize: Number.parseInt(
        process.env.MAX_FILE_SIZE || '524288000',
        10,
      ),
      allowedExtensions: process.env.ALLOWED_FILE_EXTENSIONS?.split(',') || [
        '.lua',
        '.json',
        '.png',
        '.jpg',
        '.jpeg',
        '.ogg',
        '.mp3',
        '.wav',
        '.ttf',
        '.otf',
      ],
    },
  };
}
