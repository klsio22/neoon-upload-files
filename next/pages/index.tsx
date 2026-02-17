import { useState, ChangeEvent, FormEvent, FC } from 'react'
import axios from 'axios'
import { getPosts } from '../server/posts'
import type { GetServerSideProps } from 'next'

interface Post {
  id: number
  imageName: string
  caption: string
  totalComments: number
  totalLikes: number
  created: Date
  imageUrl?: string
}

interface IndexProps {
  initialPosts: Post[]
}

const Index: FC<IndexProps> = ({ initialPosts }) => {
  const [posts, setPosts] = useState<Post[]>(initialPosts)
  const [file, setFile] = useState<File | undefined>()
  const [caption, setCaption] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)

  const handleFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      setFile(files[0])
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!file) {
      alert('Please select a file')
      return
    }

    setIsLoading(true)
    const formData = new FormData()
    formData.append("image", file)
    formData.append("caption", caption)
    
    try {
      const response = await axios.post("/api/posts", formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      
      // Adiciona o novo post à lista
      setPosts([response.data, ...posts])
      
      // Limpa o formulário
      setFile(undefined)
      setCaption("")
      
      // Limpa o input file
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement
      if (fileInput) {
        fileInput.value = ''
      }
      
      alert('Post criado com sucesso!')
    } catch (error) {
      console.error('Error creating post:', error)
      alert('Erro ao criar post')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeletePost = async (id: number) => {
    if (!confirm('Tem certeza que deseja deletar este post?')) return

    try {
      await axios.delete(`/api/posts/${id}`)
      setPosts(posts.filter(post => post.id !== id))
      alert('Post deletado com sucesso!')
    } catch (error) {
      console.error('Error deleting post:', error)
      alert('Erro ao deletar post')
    }
  }

  const handleLikeClick = ({id}: {id: number}) => {
    console.log(`Liked post ${id}`)
  }

  const handleCommentClick = ({id}: {id: number}) => {
    console.log(`Commented on post ${id}`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-2xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">InstaSam</h1>
          <p className="text-gray-600 mt-2">Compartilhe seus momentos</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Upload Form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Criar novo post</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Imagem
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelected}
                disabled={isLoading}
                className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-indigo-50 file:text-indigo-700
                  hover:file:bg-indigo-100
                  disabled:opacity-50"
                required
              />
              {file && (
                <p className="mt-2 text-sm text-gray-600">
                  Arquivo selecionado: {file.name}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Descrição
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                disabled={isLoading}
                placeholder="Escreva uma descrição para sua imagem..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50"
                rows={3}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Enviando...' : 'Compartilhar'}
            </button>
          </form>
        </div>

        {/* Posts List */}
        <div className="space-y-8">
          {posts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">Nenhum post ainda. Seja o primeiro a compartilhar!</p>
            </div>
          ) : (
            posts.map(post => (
              <div key={`post-${post.id}`} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-semibold text-gray-900">Usuário</p>
                    <p className="text-sm text-gray-500">
                      {new Date(post.created).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeletePost(post.id)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Deletar
                  </button>
                </div>

                {post.imageUrl && (
                  <img
                    src={post.imageUrl}
                    alt={post.caption}
                    className="w-full rounded-lg mb-4 max-h-96 object-cover"
                  />
                )}

                <p className="text-gray-700 mb-4">{post.caption}</p>

                <div className="flex gap-6 text-gray-600">
                  <button
                    onClick={() => handleLikeClick({id: post.id})}
                    className="flex items-center gap-2 hover:text-red-600 transition-colors"
                  >
                    ❤️ {post.totalLikes}
                  </button>
                  <button
                    onClick={() => handleCommentClick({id: post.id})}
                    className="flex items-center gap-2 hover:text-blue-600 transition-colors"
                  >
                    💬 {post.totalComments}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  )
}

export default Index

export const getServerSideProps: GetServerSideProps<IndexProps> = async () => {
  try {
    const posts = await getPosts()
    return {
      props: {
        initialPosts: JSON.parse(JSON.stringify(posts))
      }
    }
  } catch (error) {
    console.log('Erro ao carregar posts:', error instanceof Error ? error.message : 'Unknown error')
    return {
      props: {
        initialPosts: []
      }
    }
  }
}
