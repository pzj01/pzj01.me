<template>
  <time :datetime="today.toLocaleDateString()">{{ format(today, 'yyyy年MM月dd日', { locale: zhCN }) }}</time>
</template>

<script lang="ts" setup>
import { zhCN } from 'date-fns/locale'
import { format } from 'date-fns/format'

const today = new Date()
</script>