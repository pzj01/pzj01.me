<script setup lang="ts">
const isShowImg = ref(false)
const image = reactive<Pick<HTMLImageElement, 'src' | 'alt'>>({
  src: '',
  alt: '',
})

function closeLightbox() {
  isShowImg.value = false
  document.body.style.overflow = ''
}

onMounted(() => {
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement

    if (
      target instanceof HTMLImageElement
    ) {
      image.src = target.src
      image.alt = target.alt
      isShowImg.value = true
      document.body.style.overflow = 'hidden'
    }
  })

  document.addEventListener('keydown', (e) => {
    // ESC 退出
    if (e.key === 'Escape' && isShowImg.value) {
      closeLightbox()
    }
  })
})
</script>

<template>
  <div font-sans>
    <TheNav />
    <RouterView />
  </div>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-show="isShowImg"
        data-lightbox
        role="dialog"
        aria-modal="true"
        aria-label="图片预览"
        z-50 fixed inset-0 backdrop-blur bg="black/50"
        flex="~ justify-center items-center"
        cursor-zoom-out
        @click="closeLightbox"
      >
        <img object-contain max-w="95vw" max-h="95vh" :src="image.src" :alt="image.alt">
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 300ms ease-in-out;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
}
</style>
