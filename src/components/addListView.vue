<template>
    <div class="addView" v-show="isShow" @mousedown="startDrag" ref="dragView">
        <span class="title">待办编辑</span>
        <div class="message">
            <div class="message_left">
                <span class="message_left_span" v-for="value in message_title">{{ value }}</span>
            </div>
            <div class="message_right">
                <input type="text" v-model="title" :class="{ 'error-flash': titleError }">
                <input type="text" v-model="remark">
                <input type="datetime-local" value="" v-model="selectedDatestr" class="date-picker"
                    :class="{ 'error-flash': dateError }">
            </div>
            <div class="notice">
                <span>(必填)</span>
                <span></span>
                <span>(必填)</span>
            </div>
        </div>
        <div class="submitBox">
            <button class="submitButton" @click="addlist">确认</button>
            <button class="quitButton" @click="quitAdd">取消</button>
        </div>
    </div>
    <div class="background" v-show="isShow"></div>
</template>

<script setup lang="ts" name="addListView">
    import { useAddlistView } from "@/store/useaddlistview"
    import { storeToRefs } from "pinia";
    import { computed, onUnmounted, ref } from "vue";
    import { useListStore } from "@/store/list"
    import { type toDoList } from "@/utils/todoList";

    import emitter from "@/utils/emitter";

    const addlistviewstore = useAddlistView()
    let { isShow } = storeToRefs(addlistviewstore)

    const liststore = useListStore()
    let { getStateofEmergency, addList, updateList } = liststore

    const message_title = ["标题:", "备注:", "截止日期:"]

    let selectedDate = ref<Date | null>(null)

    // 计算属性
    const selectedDatestr = computed({
        get: () => {
            if (!selectedDate.value) return ""
            // 取本地时间而不是 toISOString (避免时区问题)
            const year = selectedDate.value.getFullYear()
            const month = String(selectedDate.value.getMonth() + 1).padStart(2, "0")
            const day = String(selectedDate.value.getDate()).padStart(2, "0")
            const hours = String(selectedDate.value.getHours()).padStart(2, "0")
            const minutes = String(selectedDate.value.getMinutes()).padStart(2, "0")
            return `${year}-${month}-${day}T${hours}:${minutes}`
        },
        set: (val: string) => {
            selectedDate.value = val ? new Date(val) : null
        }
    })

    let title = ref<string>("")
    let remark = ref<string>("")
    // 跟踪错误
    let titleError = ref(false)
    let dateError = ref(false)
    let editingTodo = ref<toDoList | null>(null)  // 当前正在编辑的 todo，默认 null 表示新增

    function addlist() {
        if (!title.value || !selectedDate.value) {
            titleError.value = !title.value
            dateError.value = !selectedDate.value

            let hasError = false

            if (!title.value) {
                titleError.value = true
                hasError = true
            }
            // 检查日期是否为空
            if (!selectedDate.value) {
                dateError.value = true
                hasError = true
            }
            if (hasError) {
                setTimeout(() => {
                    titleError.value = false
                    dateError.value = false
                }, 1000)
            }
        } else {
            const StateofEmergency = getStateofEmergency(selectedDate.value)

            if (editingTodo.value) {
                // ✅ 编辑模式：保留原 id
                const updated: toDoList = {
                    ...editingTodo.value,
                    title: title.value,
                    remark: remark.value,
                    deadLine: selectedDate.value,
                    stateofEmergency: StateofEmergency,
                }
                updateList(updated)
            } else {
                // ✅ 新增模式：不传 id
                addList({
                    title: title.value,
                    deadLine: selectedDate.value,
                    remark: remark.value,
                    stateofEmergency: StateofEmergency,
                    status: "Progressing",   // ✅ 新增时默认状态
                    checked: false // 默认复选框状态为没有
                })
            }
            quitAdd()
        }
    }
    function quitAdd() {
        isShow.value = false
        title.value = ""
        remark.value = ""
        selectedDatestr.value = ""
        editingTodo.value = null   // ✅ 重置为新增模式
    }

    emitter.on('settingList', (val) => {
        let todo = val as toDoList
        title.value = todo.title
        remark.value = todo.remark ?? ""
        // 把 Date 格式化为 yyyy-MM-ddTHH:mm
        if (todo.deadLine instanceof Date && !isNaN(todo.deadLine.getTime())) {
            const year = todo.deadLine.getFullYear()
            const month = String(todo.deadLine.getMonth() + 1).padStart(2, "0")
            const day = String(todo.deadLine.getDate()).padStart(2, "0")
            const hours = String(todo.deadLine.getHours()).padStart(2, "0")
            const minutes = String(todo.deadLine.getMinutes()).padStart(2, "0")

            selectedDatestr.value = `${year}-${month}-${day}T${hours}:${minutes}`
        } else {
            selectedDatestr.value = ""
        }

        editingTodo.value = todo   // ✅ 设置为编辑模式
        isShow.value = true
    })

    onUnmounted(() => {
        // 解绑事件
        emitter.off('settingList')
    })

    let dragging = ref(false);  // 拖动状态
    let offsetX = ref(0);       // 鼠标相对组件的 X 偏移量
    let offsetY = ref(0);       // 鼠标相对组件的 Y 偏移量
    // 开始拖动
    const startDrag = (event: MouseEvent) => {
        dragging.value = true;
        offsetX.value = event.clientX - (event.target as HTMLElement).getBoundingClientRect().left;
        offsetY.value = event.clientY - (event.target as HTMLElement).getBoundingClientRect().top;
        document.addEventListener("mousemove", drag);  // 监听鼠标移动事件
        document.addEventListener("mouseup", stopDrag); // 监听鼠标释放事件
    };

    // 执行拖动
    const drag = (event: MouseEvent) => {
        if (dragging.value) {
            const dragView = document.querySelector(".addView") as HTMLElement;
            dragView.style.left = `${event.clientX - offsetX.value}px`;
            dragView.style.top = `${event.clientY - offsetY.value}px`;
        }
    };

    // 停止拖动
    const stopDrag = () => {
        dragging.value = false;
        document.removeEventListener("mousemove", drag);
        document.removeEventListener("mouseup", stopDrag);
    };

</script>

<style scoped>
    .addView {
        width: 400px;
        height: 400px;
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(255, 255, 255, 0.7);
        /* 半透明白色 */
        border: 1px solid rgba(255, 255, 255, 0.3);
        backdrop-filter: blur(5px);
        /* 背景模糊效果 */
        z-index: 10;
        display: flex;
        flex-direction: column;
        align-items: center;
        box-sizing: border-box;
        padding: 12px 10px;
        cursor: move;
    }


    /* 拖动状态下的样式 */
    .addView.dragging {
        cursor: move;
    }

    .background {
        width: 100%;
        height: 100%;
        margin: 0;
        position: absolute;
        background: rgba(255, 255, 255, 0.1);
        /* 半透明白色背景 */
        backdrop-filter: blur(1px);
    }

    .title {
        font-size: 30px;
        letter-spacing: 8px;
        border-bottom: 1px solid black;
    }

    .message {
        display: flex;
        height: 100%;
        box-sizing: border-box;
        padding: 50px 0;
    }

    .message_left {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        box-sizing: border-box;
        margin-right: 20px;
    }

    .message span {
        font-size: 20px;
        text-align: right;
        /* 文字右对齐 */
    }

    .message_right {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        box-sizing: border-box;
        /* padding: 3px 0; */
    }

    .message_right input {
        padding: 8px 12px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 14px;
        transition: border-color 0.3s ease;
    }

    .message_right input:focus {
        outline: none;
        border-color: #7678e6;
        box-shadow: 0 0 0 2px rgba(118, 120, 230, 0.2);
    }

    .submitBox {
        height: 20%;
        display: flex;
        align-items: center;
    }

    .submitButton,
    .quitButton {
        height: 80%;
        width: 80px;
        margin: 0 20px;
        cursor: pointer;
        border: 0;
        border-radius: 10px;
        background-color: #abacec;
    }

    .submitButton:hover,
    .quitButton:hover {
        background-color: #7678e6;
    }

    .notice {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        color: rgb(214, 69, 69);
        box-sizing: border-box;
        padding: 5px 0;
    }

    .notice span {
        font-size: 13px;
    }

    /* 日期选择器样式 */
    .date-picker {
        padding: 8px 12px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 14px;
        background-color: white;
        cursor: pointer;
        transition: border-color 0.3s ease;
        color: #333;
    }

    .date-picker:focus {
        outline: none;
        border-color: #7678e6;
        box-shadow: 0 0 0 2px rgba(118, 120, 230, 0.2);
    }

    .date-picker:hover {
        border-color: #999;
    }

    /* 自定义日期选择器的颜色 */
    .date-picker::-webkit-calendar-picker-indicator {
        cursor: pointer;
        filter: opacity(0.7);
        transition: filter 0.3s ease;
    }

    .date-picker:hover::-webkit-calendar-picker-indicator {
        filter: opacity(1);
    }

    /* 错误闪烁效果 */
    .error-flash {
        border-color: #ff4757 !important;
        animation: flash-red 1s ease-in-out;
    }

    @keyframes flash-red {

        0%,
        100% {
            border-color: #ddd;
            box-shadow: none;
        }

        25%,
        75% {
            border-color: #ff4757;
            box-shadow: 0 0 10px rgba(255, 71, 87, 0.5);
        }

        50% {
            border-color: #ff4757;
            box-shadow: 0 0 15px rgba(255, 71, 87, 0.8);
        }
    }
</style>