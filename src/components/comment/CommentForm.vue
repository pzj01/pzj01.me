<script lang="ts" setup>
import type { User } from '@supabase/supabase-js'
import { storeToRefs } from 'pinia'
import { supabase } from '../../utils/supabase'

const route = useRoute()
const content = ref('')
const commentStore = useCommentStore()
const { session } = storeToRefs(commentStore)
const toast = useToast()

async function sendComment(user: User) {
  const trimmed = content.value.trim()
  if (!trimmed) {
    toast.warning({
      title: '提示',
      message: '评论内容不能为空',
    })
    return
  }

  await commentStore.addComment({
    post_slug: route.path.replace(/^\/+|\/+$/g, ''),
    user_id: user.user_metadata.provider_id,
    content: trimmed,
    username: user.user_metadata.user_name,
  })

  content.value = ''
}

function github() {
  supabase.auth.signInWithOAuth({
    provider: 'github',
    options: {
      redirectTo: `${window.location.origin}${route.fullPath}`,
    },
  })
}
</script>

<template>
  <div border="1 gray-200 dark:gray-700" bg="white dark:gray-800" rounded p-4 transition-colors>
    <button v-if="!session" github-btn mx-auto @click="github">
      <i i-ri-github-fill s-6 mr-2 />
      通过Github登录
    </button>
    <form v-else @submit.prevent="sendComment(session.user)">
      <div flex="~ gap-x-4">
        <label for="comment">
          <img :src="session.user.user_metadata.avatar_url" object-cover s-12 rounded-full :alt="session.user.user_metadata.user_name">
        </label>
        <textarea
          id="comment"
          v-model="content"
          flex-1
          text="gray-900 dark:white"
          resize-none
          outline-none
          bg="white dark:gray-800"
          rows="4"
          placeholder="请输入评论"
        />
      </div>
      <button ml-auto type="submit" github-btn rounded-md :disabled="!content.trim()" class="disabled:opacity-50 disabled:cursor-not-allowed">
        发送留言
      </button>
    </form>
  </div>
</template>
