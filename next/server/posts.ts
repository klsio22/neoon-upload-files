import sharp from 'sharp'
import crypto from 'crypto'

import { PrismaClient } from "@prisma/client"
import { uploadFile, getObjectSignedUrl, deleteFile } from './s3'

const prisma = new PrismaClient()

const generateFileName = (bytes: number = 32): string => crypto.randomBytes(bytes).toString('hex')

interface PostWithUrl {
  id: number
  imageName: string
  caption: string
  totalComments: number
  totalLikes: number
  created: Date
  imageUrl?: string
}

interface FileUpload {
  buffer: Buffer
  mimetype: string
}

export async function getPosts(): Promise<PostWithUrl[]> {
  const posts = await prisma.posts.findMany({orderBy: [{ created: 'desc'}]})
  for (let post of posts) {
    const imageUrl = await getObjectSignedUrl(post.imageName)
    ;(post as PostWithUrl).imageUrl = imageUrl
  }
  return posts as PostWithUrl[]
}

export async function createPost(file: FileUpload, caption: string) {
  const imageName = generateFileName()

  const fileBuffer = await sharp(file.buffer)
    .resize({ height: 1920, width: 1080, fit: "contain" })
    .toBuffer()

  await uploadFile(fileBuffer, imageName, file.mimetype)

  const post = await prisma.posts.create({
    data: {
      imageName,
      caption,
    }
  })
  
  return post
}

export async function deletePost(id: number) {
  const post = await prisma.posts.findUnique({where: {id}}) 

  if (!post) {
    throw new Error('Post not found')
  }

  await deleteFile(post.imageName)

  await prisma.posts.delete({where: {id: post.id}})

  return post
}
