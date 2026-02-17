import { ChatBubbleOvalLeftIcon, UserIcon, TrashIcon } from '@heroicons/react/24/solid'
import { HeartIcon as HeartOutline } from '@heroicons/react/24/outline'
import { FC } from 'react'

interface Post {
  id: number
  caption: string
  imageUrl: string
  totalComments: number
  totalLikes: number
}

interface SinglePostProps {
  className?: string
  post: Post
  likeClicked: (props: { id: number }) => void
  commentClicked: (props: { id: number }) => void
  deletePostClicked: (props: { id: number }) => void
}

const SinglePost: FC<SinglePostProps> = ({className = '', post, likeClicked, commentClicked, deletePostClicked}) => {
  const {id, caption, imageUrl, totalComments, totalLikes} = post
  
  return (
    <div className={className + ' outline-1'} style={{width:650}}>

      <div className="flex flex-col space-y-2">

      <div className="flex flex-row items-center space-x-4 cursor-pointer active:opacity-80">
        <UserIcon className='cursor-pointer hover:text-gray-900 active:text-gray-700 h-14 w-14 text-gray-700' />
        <p className="text-lg  hover:underline">username</p>
      </div>

        <p className="text-base">{caption}</p>

        <div className="flex flex-row items-end space-x-4 justify-center">


          <img className="rounded" width="430" height="768" src={imageUrl} alt={caption}></img>

          {/* Actions */}
          <div className='flex flex-col space-y-4'>
            <div className='flex flex-col items-center' onClick={() => likeClicked({id})}>
              <HeartOutline className='cursor-pointer hover:text-gray-900 active:text-gray-700 h-14 w-14 text-gray-700' />
              <p>{totalLikes}</p>
            </div>
            <div className='flex flex-col items-center' onClick={() => commentClicked({id})}>
              <ChatBubbleOvalLeftIcon className='cursor-pointer hover:text-gray-900 active:text-gray-700 h-14 w-14 text-gray-700' />
              <p>{totalComments}</p>
            </div>

            <div className='flex flex-col items-center' onClick={() => deletePostClicked({id})}>
              <TrashIcon className='cursor-pointer hover:text-gray-900 active:text-gray-700 h-14 w-14 text-gray-700' />
            </div>
          </div>          
        </div>

      </div>
    </div>
  )
}

export default SinglePost
