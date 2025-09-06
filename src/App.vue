<template>
  <div class="app">
    <div class="topTitle">
      <div class="title">To-Do List</div>
      <button class="themeChange" @click="changeTheme">
        <span class="iconfont icon-yueliang themeActive" v-show="theme"></span>
        <span class="iconfont icon-taiyang" v-show="!theme"></span>
      </button>
    </div>
    <div class="addInputBox">
      <input type="text" placeholder="input title to search a task..." v-model="inputValue">
      <button class="addButton" @click="searchList()">search</button>
    </div>
    <div class="todoList">
      <todoList />
    </div>
  </div>
  <addListView />
</template>

<script setup lang="ts" name="App">
  import addListView from './components/addListView.vue';
  import { onMounted, ref } from 'vue'
  import todoList from './components/todoList.vue'

  import { useListStore } from './store/list'

  const time = new Date()
  const themeHours = time.getHours()
  let inputValue = ref('') // Fixed typo: inputVlaue to inputValue


  // 为true是白天
  let theme = ref(false)

  if (themeHours >= 8 && themeHours <= 19) {
    theme.value = true
  } else {
    theme.value = false
  }
  // 主题：dark 或 light
  const themeClassName = ref<"light" | "dark">("light")
  const liststore = useListStore()
  const { updateAllEmergency, scheduleDailyUpdate, scheduleStatusUpdate } = liststore

  onMounted(() => {
    changeTheme()
    // 启动时立即更新一次，并启动定时任务,更新待办事件紧急度
    updateAllEmergency();
    scheduleDailyUpdate();
    scheduleStatusUpdate()
  })

  function changeTheme() {
    theme.value = !theme.value
    // 同时修改 body 的 class，保证全局生效
    themeClassName.value = theme.value ? "dark" : "light"
    // 先移除旧主题
    document.body.classList.remove("light", "dark")
    // 添加新主题
    document.body.classList.add(themeClassName.value)
  }


  function searchList() {
    if (inputValue.value.trim() !== '') {
      // 搜索功能：根据标题过滤待办事项列表
      const matchedItem = liststore.todolist.find(item => item.title.includes(inputValue.value));

      // 检查是否找到了匹配的项
      if (matchedItem) {
        console.log('找到任务:', matchedItem.title);

        // 获取匹配项的 DOM 元素
        const listElement = document.getElementById(matchedItem.id.toString());
        if (listElement) {
          // 滚动到匹配的项
          listElement.scrollIntoView({
            behavior: 'smooth',
            block: 'start'  // 将匹配的项滚动到屏幕顶部
          });
        }
      } else {
        console.log('没有找到匹配的任务。');
      }

      // 搜索后清空输入框
      inputValue.value = '';
    } else {
      console.log('搜索框为空。');
    }
  }




</script>

<style scoped>
  @import url("./style/app.css");
</style>

<style>
  body.light {
    color: black;
    background: linear-gradient(135deg, #e6d9f6, #d4e4f8);
  }

  body.dark {
    color: white;
    background: linear-gradient(135deg, #232526, #414345);
    /* 渐变色 */
  }
</style>