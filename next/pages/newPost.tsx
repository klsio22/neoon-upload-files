import { useState, ChangeEvent, FormEvent, FC } from 'react'
import { useRouter } from 'next/router'
import axios from 'axios'

import NavBar from '../components/NavBar'

const NewPost: FC = () => {  
  const router = useRouter();
  const [file, setFile] = useState<File | undefined>()
  const [caption, setCaption] = useState<string>("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!file) {
      alert('Please select a file')
      return
    }

    const formData = new FormData();
    formData.append("image", file)
    formData.append("caption", caption)
    
    try {
      await axios.post("/api/posts", formData, { headers: {'Content-Type': 'multipart/form-data'}})
      router.push("/")
    } catch (error) {
      console.error('Error creating post:', error)
      alert('Failed to create post')
    }
  }

  const fileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      setFile(files[0])
    }
	}

  return (
    <div>
      <NavBar></NavBar>
      <div>
        <div className="flex flex-col items-center justify-center">

            <form onSubmit={submit} style={{width:650}} className="flex flex-col space-y-5 px-5 py-14">
              <input onChange={fileSelected} type="file" accept="image/*"></input>
              <input value={caption} onChange={e => setCaption(e.target.value)} type="text" placeholder='Caption'></input>
              <button type="submit">Submit</button>
            </form>

        </div>
      </div>
    </div>
  )
}

export default NewPost
