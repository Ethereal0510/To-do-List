import { defineStore } from "pinia";
import { ref, nextTick } from "vue";
import { type toDoList } from "@/utils/todoList";

let idCounter = 0;

export const useListStore = defineStore('List', () => {
    // 使用 ref 来保持对 todolist 的引用
    let todolist = ref<Array<toDoList>>([]);

    function loadFromLocalStorage() {
        try {
            const storedData = localStorage.getItem('todolist');
            if (storedData) {
                const parsedData = JSON.parse(storedData);
                console.log('Loaded from localStorage:', parsedData);

                const restoredData = parsedData.map((item: any) => ({
                    ...item,
                    deadLine: new Date(item.deadLine) // 将字符串转换为 Date 对象
                }));

                todolist.value = restoredData;

                // 更新 idCounter 为最大 id
                if (restoredData.length > 0) {
                    idCounter = Math.max(...restoredData.map((item: toDoList) => item.id));
                }

                // 确保数据加载完成后再更新 UI
                nextTick(() => {
                    console.log('数据加载完成，UI 更新');
                });
            } else {
                console.log('No data found in localStorage');
            }
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            todolist.value = [];
        }
    }

    function saveToLocalStorage() {
        try {
            localStorage.setItem('todolist', JSON.stringify(todolist.value));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
        }
    }

    // 🔥 关键修复：在 store 初始化时立即加载数据
    loadFromLocalStorage();

    function getList() {
        // 先更新一次状态，保证最新
        updateStatus();

        // 三个状态分开排序
        const progressing = todolist.value
            .filter(item => item.status === "Progressing")
            .sort((a, b) => a.deadLine.getTime() - b.deadLine.getTime());

        const completed = todolist.value
            .filter(item => item.status === "Completed")
            .sort((a, b) => a.deadLine.getTime() - b.deadLine.getTime());

        const expired = todolist.value
            .filter(item => item.status === "Expired")
            .sort((a, b) => a.deadLine.getTime() - b.deadLine.getTime());

        // 按顺序拼接
        return [...progressing, ...completed, ...expired];
    }

    function addList(newList: Omit<toDoList, "id">) {
        todolist.value.push({
            ...newList,
            id: ++idCounter
        });
        saveToLocalStorage();
    }

    function deleteList(id: number) {
        const index = todolist.value.findIndex(item => item.id === id);
        if (index !== -1) {
            todolist.value.splice(index, 1);
            saveToLocalStorage();
        }
    }

    function updateList(updated: toDoList) {
        const index = todolist.value.findIndex(item => item.id === updated.id);
        if (index !== -1) {
            todolist.value[index] = updated;
            saveToLocalStorage();
        }
    }

    function getStateofEmergency(deadLine: Date) {
        const now = new Date();
        const nowTimestamp = now.getTime();
        const deadlineTimestamp = deadLine.getTime();
        const diffInMilliseconds = deadlineTimestamp - nowTimestamp;
        const diffInDays = diffInMilliseconds / (24 * 60 * 60 * 1000);

        if (diffInDays >= 7 || diffInDays < 0) {
            return "inferior";
        } else if (diffInDays >= 1 && diffInDays < 7) {
            return "medium";
        } else {
            return "superior";
        }
    }

    function updateAllEmergency() {
        todolist.value.forEach((item) => {
            item.stateofEmergency = getStateofEmergency(item.deadLine);
        });
        saveToLocalStorage();
    }

    function scheduleDailyUpdate() {
        const now = new Date();
        const nextMidnight = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + 1,
            0, 0, 0, 0
        );

        const timeUntilMidnight = nextMidnight.getTime() - now.getTime();

        setTimeout(() => {
            updateAllEmergency();
            setInterval(updateAllEmergency, 24 * 60 * 60 * 1000);
        }, timeUntilMidnight);
    }

    function updateStatus() {
        const now = new Date().getTime();

        // 遍历所有任务，更新状态并保存到 LocalStorage
        todolist.value.forEach(item => {
            if (item.status === "Completed") return;

            if (item.deadLine.getTime() < now) {
                item.status = "Expired";  // 标记为过期
                item.checked = false;     // 取消勾选复选框
            } else {
                item.status = "Progressing";  // 标记为进行中
                item.checked = false;         // 确保进行中时复选框不勾选
            }
        });

        // 保存更新后的任务列表到 LocalStorage
        saveToLocalStorage();
    }


    function scheduleStatusUpdate() {
        updateStatus();
        setInterval(updateStatus, 60 * 1000);
    }

    return {
        todolist,
        getList,
        addList,
        deleteList,
        updateList,
        getStateofEmergency,
        updateAllEmergency,
        scheduleDailyUpdate,
        scheduleStatusUpdate,
        loadFromLocalStorage // 🔥 暴露加载函数，以备需要时手动调用
    };
});