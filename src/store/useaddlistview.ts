import { defineStore } from "pinia";
import { ref } from "vue";

export const useAddlistView = defineStore("addListView", ()=>{
    let isShow = ref(false)


    return {isShow}
})