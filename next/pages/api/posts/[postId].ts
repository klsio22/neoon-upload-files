import { NextApiRequest, NextApiResponse } from 'next'
import { createRouter } from "next-connect"
import { deletePost } from '../../../server/posts'

const router = createRouter<NextApiRequest, NextApiResponse>()

router.delete(async (req: NextApiRequest, res: NextApiResponse) => {
  try {
    const { postId } = req.query
    const post = await deletePost(+(postId as string))
    res.send(post)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to delete post' })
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
