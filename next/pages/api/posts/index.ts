import { NextApiRequest, NextApiResponse } from 'next'
import { createRouter } from "next-connect"
import multer from "multer"
import { getPosts, createPost } from '../../../server/posts'

interface ExtendedRequest extends NextApiRequest {
  file?: Express.Multer.File
}

const router = createRouter<ExtendedRequest, NextApiResponse>()

const storage = multer.memoryStorage()
const upload = multer({ storage: storage })

router.get(async (req: ExtendedRequest, res: NextApiResponse) => {
  try {
    const posts = await getPosts()
    res.status(200).send(posts)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to fetch posts' })
  }
})

router.post(upload.single('image'), async (req: ExtendedRequest, res: NextApiResponse) => {
  try {
    const file = req.file
    const caption = req.body.caption
    
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }
    
    const post = await createPost({ buffer: file.buffer, mimetype: file.mimetype }, caption)
    
    res.status(201).send(post)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to create post' })
  }
})

export default router.handler({
  onError: (err, req, res) => {
    console.error(err.stack);
    res.status(500).end("Something broke!");
  },
  onNoMatch: (req, res) => {
    res.status(404).end("Page is not found");
  },
})

export const config = {
  api: {
    bodyParser: false,
  },
}
