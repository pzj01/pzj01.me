import type { Session } from '@supabase/supabase-js'
import type { Comment } from '../types'
import { compareAsc } from 'date-fns'
import { defineStore } from 'pinia'
import { supabase } from '../utils/supabase'

export const useCommentStore = defineStore('comment', () => {
  const session = ref<Session | null>(null)
  const comments = ref<Comment[]>([])
  const isLogin = computed(() => Boolean(session.value))
  const route = useRoute()
  const toast = useToast()

  function getCurrentSlugs() {
    const fullSlug = route.path.replace(/^\/+|\/+$/g, '')
    const shortSlug = route.path.split('/').filter(Boolean).at(-1) || fullSlug
    return { fullSlug, shortSlug }
  }

  watchEffect(async () => {
    if (typeof window === 'undefined')
      return

    const { data, error } = await supabase.auth.getSession()

    if (error) {
      console.error(error)
      return
    }

    session.value = data.session
    const { fullSlug, shortSlug } = getCurrentSlugs()
    fetchComments(fullSlug, shortSlug)
  })

  async function fetchComments(fullSlug: string, shortSlug?: string) {
    const slugs = shortSlug && shortSlug !== fullSlug ? [fullSlug, shortSlug] : [fullSlug]
    const { data, error } = await supabase.from('comments').select('*').in('post_slug', slugs)

    if (error) {
      console.error(error)
      return error
    }

    comments.value = (data as Comment[]).sort((a, b) => compareAsc(a.created_at, b.created_at))
  }

  async function addComment(comment: Omit<Comment, 'id' | 'created_at'>) {
    const { error } = await supabase.from('comments').insert(comment)

    if (error) {
      console.error(error)
      toast.error({
        title: 'Error',
        message: '添加留言失败',
      })
      return error
    }

    toast.success({
      title: 'Success',
      message: '添加留言成功',
    })

    const { fullSlug, shortSlug } = getCurrentSlugs()
    return fetchComments(fullSlug, shortSlug)
  }

  async function deleteComment(id: string) {
    const { error } = await supabase.from('comments').delete().eq('id', id)

    if (error) {
      toast.error({
        title: 'Error',
        message: '删除留言失败',
      })
      return error
    }

    toast.success({
      title: 'Success',
      message: '删除留言成功',
    })

    const { fullSlug, shortSlug } = getCurrentSlugs()
    return fetchComments(fullSlug, shortSlug)
  }

  async function updateComment(comment: Comment) {
    const { error } = await supabase.from('comments').update(comment).eq('id', comment.id)

    if (error) {
      toast.error({
        title: 'Error',
        message: '更新留言失败',
      })
      return error
    }

    toast.success({
      title: 'Success',
      message: '更新留言成功',
    })

    const { fullSlug, shortSlug } = getCurrentSlugs()
    return fetchComments(fullSlug, shortSlug)
  }

  return {
    session,
    comments,
    isLogin,
    addComment,
    deleteComment,
    updateComment,
  }
})
