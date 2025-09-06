<template>
    <div class="main-content">
        <div class="selectList">
            <div class="selectListButton allList" :class="{ 'activeSelect': activeList === 'allList' }"
                @click="changeList('allList')">All</div>
            <div class="selectListButton progressList" :class="{ 'activeSelect': activeList === 'progressList' }"
                @click="changeList('progressList')">In Progress</div>
            <div class="selectListButton completedList" :class="{ 'activeSelect': activeList === 'completedList' }"
                @click="changeList('completedList')">Completed</div>
            <div class="selectListButton expiredList" :class="{ 'activeSelect': activeList === 'expiredList' }"
                @click="changeList('expiredList')">Expired</div>
            <button class="addButton" @click="addAList">Add</button>
        </div>
        <div class="todo-List">
            <div class="listCard" v-for="list in todoList" :key="list.id" :id="list.id.toString()">
                <input type="checkbox" :id="'checkbox' + list.id" v-model="list.checked" @click="changeStatus(list)"
                    :disabled="list.status === 'Expired'" />
                <div class="listDetail">
                    <div class="listTitle" :class="{ 'isExpired': list.status === 'Expired' }">{{ list.title }}</div>
                    <div class="otherDetail">
                        <span class="iconfont icon-rili"></span>
                        <span class="otherDetailTime">{{ list.deadLine ? list.deadLine.toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                        }) : "" }}</span>
                        <span class="otherDetailRemark">{{ list.remark }}</span>
                    </div>
                </div>
                <div class="listOptions">
                    <span
                        :class="['iconfont icon-shangjiantou', emergencyStatus(list.stateofEmergency, list.status)]"></span>
                    <span class="iconfont icon-shezhi" @click="settinglist(list)"
                        :class="{ 'disabled': list.status === 'Expired' }"
                        :style="{ cursor: list.status === 'Expired' ? 'not-allowed' : 'pointer' }">
                    </span>
                    <span class="iconfont icon-lajitong" @click="deletelist(list.id)"></span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts" name="todoList">

    import { computed, onMounted, ref } from 'vue';
    import { useListStore } from "@/store//list"
    import { useAddlistView } from '@/store/useaddlistview';
    import { storeToRefs } from 'pinia';

    import emitter from '@/utils/emitter';
    import { type toDoList } from "@/utils/todoList";

    const liststore = useListStore()
    const { getList, deleteList, updateList } = liststore

    const addlistviewstore = useAddlistView()
    let { isShow } = storeToRefs(addlistviewstore)

    // 定义一个枚举（状态 -> 过滤函数）
    const filters: Record<string, (list: toDoList[]) => toDoList[]> = {
        allList: (list) => list,
        progressList: (list) => list.filter(item => item.status === "Progressing"),
        completedList: (list) => list.filter(item => item.status === "Completed"),
        expiredList: (list) => list.filter(item => item.status === "Expired")
    };

    let activeList = ref<"allList" | "progressList" | "completedList" | "expiredList">("allList");

    onMounted(() => {
        changeList("allList")
    })

    const todoList = computed(() => {
        const all = getList();
        let filtered = filters[activeList.value]?.(all) ?? all;

        // 按截止时间升序排序（没有截止时间的放最后）
        return filtered.slice().sort((a, b) => {
            if (!a.deadLine) return 1;
            if (!b.deadLine) return -1;
            return new Date(a.deadLine).getTime() - new Date(b.deadLine).getTime();
        });
    });

    function changeList(listType: "allList" | "progressList" | "completedList" | "expiredList") {
        activeList.value = listType;
    }
    function addAList() {
        isShow.value = true
    }

    // 先定义一个映射字典
    const emergencyMap: Record<string, string> = {
        superior: "superior",
        medium: "medium",
        inferior: "inferior",
    };

    function emergencyStatus(status: string, listStatus: string) {
        if (listStatus === 'Completed' || listStatus === 'Expired') {
            return emergencyMap.inferior;
        }
        return emergencyMap[status] ?? "";
    }


    function settinglist(listElement: toDoList) {
        emitter.emit('settingList', listElement)
    }

    function deletelist(id: number) {
        deleteList(id)
    }

    function changeStatus(list: toDoList) {
        // 如果任务已经过期，则不允许修改状态
        if (list.status === "Expired") {
            return;  // 直接返回，阻止任何状态变更
        }

        // 如果任务状态是进行中并且没有过期
        if (list.status === "Progressing" && list.deadLine && new Date(list.deadLine) > new Date()) {
            list.status = "Completed";  // 标记为已完成
            list.checked = true;  // 勾选复选框
        }
        // 如果任务状态是已完成并且没有过期
        else if (list.status === "Completed" && list.deadLine && new Date(list.deadLine) > new Date()) {
            list.status = "Progressing";  // 标记为进行中
            list.checked = false;  // 取消勾选复选框
        }
        // 如果任务状态过期，标记为过期并且取消勾选复选框
        else if (list.deadLine && new Date(list.deadLine) < new Date()) {
            list.status = "Expired";  // 标记为过期
            list.checked = false;  // 取消勾选复选框
        }

        // 确保任务状态被更新并触发 Vue 的渲染
        updateList(list);
    }





</script>

<style scoped>
    @import url("../style/todoList.css");
</style>