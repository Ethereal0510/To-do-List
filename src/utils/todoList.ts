export interface toDoList {
  id: number;
  title: string;
  deadLine: Date;
  remark?: string;
  status: "Progressing" | "Completed" | "Expired";
  stateofEmergency: "superior" | "medium" | "inferior";
  checked: boolean; // 新增属性
}