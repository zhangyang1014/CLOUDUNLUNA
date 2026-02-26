<template>
  <div class="setting">
    <el-form ref="form" :model="model" :rules="rules" label-width="150px">
      <el-form-item label="项目名称:" prop="projectName">
        <el-select
          v-model="model.projectName"
          :disabled="type === 'view'"
          @change="typeChange"
          style="width:100%;"
          placeholder="请选择项目名称"
        >
          <el-option
            :label="item.partnerCode"
            :value="item.id"
            v-for="(item, index) in tenantList"
            :key="index.id"
          ></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="任务名称:" prop="name">
        <el-input
          v-model="model.name"
          :disabled="type === 'view' || !model.projectName"
          placeholder="请输入任务名称"
          style="width:100%;"
          @blur="trimInput('name')"
        ></el-input>
      </el-form-item>
      <el-form-item v-if="type === 'view'" label="任务ID:">
        <el-input v-model="model.id" disabled> </el-input>
      </el-form-item>
      <el-form-item label="任务类型:" prop="type">
        <el-select
          v-model="model.type"
          :disabled="type === 'view'"
          @change="typeChange"
          style="width:100%;"
          placeholder="请选择任务类型"
        >
          <el-option
            :label="item.label"
            :value="item.value"
            v-for="(item, index) in typeList"
            :key="index.value"
          ></el-option>
        </el-select>
      </el-form-item>
      <el-radio-group
        v-model="tabPosition"
        :disabled="type === 'view'"
        style="margin-bottom: 30px; margin-left: 150px"
      >
        <el-radio-button label="no">无分组</el-radio-button>
        <el-radio-button label="has">有分组</el-radio-button>
      </el-radio-group>
      <div class="group-item" v-if="tabPosition === 'no'">
        <div class="strategy">
          <div class="item">
            <div
              class="op-item"
              v-for="(item, index) in model.noneGroup"
              :key="index"
            >
              <el-form-item :label="`触达策略${index}:`">
                <el-select
                  v-model="item.strategy"
                  :disabled="index === 0 || type === 'view'"
                  class="strategy-select"
                  style="width: 300px"
                  @change="onNoneGroupStrategyChange"
                >
                  <el-option
                    :label="strategy.strategyName"
                    :value="strategy.id"
                    v-for="strategy in getAvailableNoneGroupStrategies(index)"
                    :key="strategy.id"
                  ></el-option>
                </el-select>
                <el-input
                  v-model="item.percentage"
                  :disabled="index === 0 || type === 'view'"
                  class="right-input"
                  @input="updateNoneGroupStrategyPercentage(index, $event)"
                  type="number"
                  :min="0"
                  :max="100"
                  placeholder=""
                  :readonly="index === 0"
                >
                  <template #append>
                    <span class="rate"> %</span>
                  </template>
                </el-input>
              </el-form-item>
              <div
                class="icon"
                v-if="index > 1 && type !== 'view'"
                @click="removeStragery('noneGroup', index)"
              >
                <el-icon><Delete /></el-icon>
              </div>
            </div>
            <el-form-item>
              <div class="bottom">
                <div class="percentage-total">
                  总百分比: {{ getNoneGroupTotalPercentage() }}%
                  <span
                    v-if="getNoneGroupTotalPercentage() !== 100"
                    class="error-text"
                  >
                    (需要等于100%)
                  </span>
                  <span v-else class="success-text"> ✓ </span>
                </div>
                <div @click="addNoneGroupStrategy" v-if="type !== 'view'">
                  <div class="btn">
                    <span>+</span>
                    点击添加策略
                  </div>
                </div>
              </div>
            </el-form-item>
          </div>
        </div>
      </div>
      <div v-else>
        <div class="group">
          <div
            class="group-item"
            v-for="(item, index) in model.group"
            :key="index"
          >
            <div
              class="op-item"
              v-for="(group, groupIndex) in item.condition"
              :key="groupIndex"
            >
              <el-form-item>
                <template #label v-if="groupIndex === 0">
                  任务组{{ index + 1 }}
                  <el-tooltip
                    class="item"
                    effect="dark"
                    content="如无需分组,则删除任务组,自动默认一为个整体,但是如添加了任务组,其他任务组有信息,则该任务组必须填"
                    placement="bottom-start"
                  >
                    <el-icon><Warning /></el-icon>
                  </el-tooltip>
                  :
                </template>
                <el-select
                  v-model="group.institution"
                  :disabled="type === 'view'"
                  @change="groupChange(index, groupIndex, $event)"
                  class="left-select"
                >
                  <el-option
                    :label="item.name"
                    :value="item.paramKey"
                    v-for="(item, optionIndex) in getAvailableInstitutions(
                      index,
                      groupIndex
                    )"
                    :key="optionIndex"
                  ></el-option>
                </el-select>
                <el-select
                  v-model="group.value"
                  class="right-select"
                  multiple
                  :disabled="type === 'view'"
                  @change="onValueChange(index, groupIndex, $event)"
                >
                  <el-option
                    :label="valueItem"
                    :value="valueItem"
                    v-for="(valueItem, valueIndex) in getAvailableValues(
                      index,
                      groupIndex
                    )"
                    :key="valueIndex"
                  ></el-option>
                </el-select>
              </el-form-item>
              <div
                class="icon"
                style="color: #7db7ab"
                @click="addCondition(index, groupIndex)"
                v-if="type !== 'view'"
              >
                +
              </div>
              <div
                class="icon"
                style="color: #7db7ab"
                @click="delCondition(index, groupIndex)"
                v-if="type !== 'view'"
              >
                -
              </div>
              <div
                class="icon"
                v-if="index > 0 && type !== 'view'"
                @click="removeCondition(index, groupIndex)"
              >
              <el-icon><Delete /></el-icon>
              </div>
            </div>
            <div class="strategy">
              <div class="item">
                <div
                  class="op-item"
                  v-for="(strategy, strategyIndex) in item.strategys"
                  :key="strategyIndex"
                >
                  <el-form-item>
                    <template #label> 触达策略{{ strategyIndex }} : </template>
                    <el-select
                      v-model="strategy.strategy"
                      :disabled="strategyIndex === 0 || type === 'view'"
                      class="strategy-select"
                      style="width: 300px"
                      @change="onStrategyChange(index)"
                    >
                      <el-option
                        :label="item.strategyName"
                        :value="item.id"
                        class="fixed-width-option"
                        v-for="item in getAvailableStrategies(
                          index,
                          strategyIndex
                        )"
                        :key="item.id"
                      ></el-option>
                    </el-select>
                    <el-input
                      v-model="strategy.percentage"
                      :disabled="strategyIndex === 0 || type === 'view'"
                      class="right-input"
                      @input="
                        updateStrategyPercentage(index, strategyIndex, $event)
                      "
                      type="number"
                      :min="0"
                      :max="100"
                      placeholder=""
                      :readonly="strategyIndex === 0"
                    >
                      <template #append>
                        <span class="rate"> %</span>
                      </template>
                    </el-input>
                  </el-form-item>
                  <div
                    class="icon"
                    v-if="strategyIndex > 1 && type !== 'view'"
                    @click="removeStragery('group', index, strategyIndex)"
                  >
                    <el-icon><Delete /></el-icon>
                  </div>
                </div>
                <el-form-item>
                  <div class="bottom">
                    <div class="percentage-total">
                      总百分比: {{ getGroupTotalPercentage(index) }}%
                      <span
                        v-if="getGroupTotalPercentage(index) !== 100"
                        class="error-text"
                      >
                        (需要等于100%)
                      </span>
                      <span v-else class="success-text"> ✓ </span>
                    </div>
                    <div
                      class="btn"
                      @click="addStrategy(index)"
                      v-if="type !== 'view'"
                    >
                      <span>+</span>
                      点击添加策略
                    </div>
                  </div>
                </el-form-item>
              </div>
            </div>
          </div>
        </div>
        <el-form-item>
          <template #label>
            <span style="display: none"> 任务组</span>
          </template>
          <el-button
            class="primart"
            type="primary"
            v-if="type !== 'view'"
            @click="addGroup"
          >
            {{
              this.model.group.length
                ? "+ 添加任务组"
                : "+ 如需分组,则添加任务组"
            }}</el-button
          >
        </el-form-item>
        <div class="group">
          <div class="group-item">
            <div class="op-item">
              <el-form-item v-if="model.group.length">
                <template #label>
                  Other组
                  <el-tooltip
                    class="item"
                    effect="dark"
                    content="如无需分组,则删除任务组,自动默认一为个整体,但是如添加了任务组,其他任务组有信息,则该任务组必须填"
                    placement="bottom-start"
                  >
                    <el-icon><Warning /></el-icon>
                  </el-tooltip>
                  :
                </template>
              </el-form-item>
            </div>
            <div class="strategy">
              <div class="item">
                <div
                  class="op-item"
                  v-for="(item, index) in model.otherGroup"
                  :key="index"
                >
                  <el-form-item>
                    <template #label> 触达策略{{ index }}: </template>
                    <el-select
                      v-model="item.strategy"
                      :disabled="index === 0 || type === 'view'"
                      class="strategy-select"
                      style="width: 300px"
                      @change="onOtherStrategyChange"
                    >
                      <el-option
                        :label="strategy.strategyName"
                        :value="strategy.id"
                        v-for="strategy in getAvailableOtherStrategies(index)"
                        :key="strategy.id"
                      ></el-option>
                    </el-select>
                    <el-input
                      v-model="item.percentage"
                      :disabled="index === 0 || type === 'view'"
                      class="right-input"
                      @input="updateOtherStrategyPercentage(index, $event)"
                      type="number"
                      :min="0"
                      :max="100"
                      placeholder=""
                      :readonly="index === 0"
                    >
                      <template #append>
                        <span class="rate"> %</span>
                      </template>
                    </el-input>
                  </el-form-item>
                  <div
                    class="icon"
                    v-if="index > 1 && type !== 'view'"
                    @click="removeStragery('otherGroup', index)"
                  >
                    <el-icon><Delete /></el-icon>
                  </div>
                </div>
                <el-form-item>
                  <div class="bottom">
                    <div class="percentage-total">
                      总百分比: {{ getOtherGroupTotalPercentage() }}%
                      <span
                        v-if="getOtherGroupTotalPercentage() !== 100"
                        class="error-text"
                      >
                        (需要等于100%)
                      </span>
                      <span v-else class="success-text"> ✓ </span>
                    </div>
                    <div @click="addOtherStrategy" v-if="type !== 'view'">
                      <div class="btn">
                        <span>+</span>
                        点击添加策略
                      </div>
                    </div>
                  </div>
                </el-form-item>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- <el-form-item>
        <template #label>
          手机号去重
          <el-tooltip
            class="item"
            effect="dark"
            content="如无需分组,则删除任务组,自动默认一为个整体,但是如添加了任务组,其他任务组有信息,则该任务组必须填"
            placement="bottom-start"
          >
            <i class="el-icon-warning-outline"></i>
          </el-tooltip>
          :
        </template>
        <el-radio-group v-model="model.reset">
          <el-radio :label="3"></el-radio>
          <el-radio :label="6"></el-radio>
          <el-radio :label="9"></el-radio>
        </el-radio-group>
      </el-form-item> -->
      <el-form-item label="">
        <el-checkbox
          :disabled="type === 'view'"
          v-model="model.enableDelayedUpload"
          class="checked"
        >
          <span style="color: #fff">案件上传晚于策略开始呼叫时间依然执行</span>
        </el-checkbox>
      </el-form-item>
      <el-form-item label="案件上传类型:" prop="uploadType">
        <el-select
          v-model="model.uploadType"
          disabled
          placeholder="请选择上传类型"
        >
          <el-option
            :label="item.label"
            :value="item.value"
            v-for="(item, index) in uploadMethodList"
            :key="index"
          ></el-option>
        </el-select>
      </el-form-item>
    </el-form>
  </div>
</template>
<script>
import task from "@/options/task";
import taskOpions from "@/options/task";
import {
  getParamsList,
  getStrategyList,
  getTenantList,
  getTaskDetail,
} from "@/pages/CallManagement/OutreachTasks/lib";
import { trimInput } from "@/utils/inputUtils";
export default {
  props: { type: {} },
  data() {
    return {
      model: {
        name: "",
        id: "",
        type: "",
        enableDelayedUpload: false,
        uploadType: "API",
        projectName: "",
        group: [
          {
            condition: [{ institution: "", value: [] }],
            strategys: [
              { strategy: '-1', percentage: 100 },
              { strategy: "", percentage: "" },
            ],
          },
        ],
        otherGroup: [
          { strategy: '-1', percentage: 100 },
          { strategy: "", percentage: "" },
        ],
        noneGroup: [
          { strategy: '-1', percentage: 100 },
          { strategy: "", percentage: "" },
        ],
      },
      tabPosition: "no",
      rules: {
        name: [
          { required: true, message: "请输入任务名称" },
          { min: 2, max: 50, message: "任务名称长度在 2 到 50 个字符" },
        ],
        type: [{ required: true, message: "请选择任务类型" }],
        projectName: [{ required: true, message: "请选择项目名称" }],
        uploadType: [{ required: true, message: "请选择案件上传类型" }],
      },
      typeList: taskOpions.typeList,
      groupList: [],
      tenantList: [],
      totalList: [],
      // 分离策略列表，无分组和有分组使用不同的策略列表
      noneGroupStrategyList: [
        {
          id: '-1',
          strategyName: "空白对照",
          type: "BLANK",
        },
      ],
      groupStrategyList: [
        {
          id: '-1',
          strategyName: "空白对照",
          type: "BLANK",
        },
      ],
      uploadMethodList: task.uploadMethodList,
    };
  },
  methods: {
    // 处理输入框空格trim - 使用公共方法
    trimInput(field) {
      trimInput(this.model, field);
    },
    addGroup() {
      this.model.group.push({
        condition: [{ institution: "", value: [] }],
        strategys: [
          { strategy: '-1', percentage: 100 },
          { strategy: "", percentage: "" },
        ],
      });

      // 为新添加的任务组初始化totalList，每个任务组都有独立的groupList
      this.totalList.push([
        {
          group: JSON.parse(JSON.stringify(this.groupList)),
          value: [],
        },
      ]);
    },
    projectChange () {
      // this.getStrategyList()
    },
    // 获取任务详情
    getTaskDetail(taskGroupCollectId) {
      let data = {
        taskGroupCollectId,
      };
      getTaskDetail(data)
        .then((res) => {
          console.log(res, "res");
          if (res.code === "200" && res.data) {
            this.parseTaskDetail(res.data);
          } else {
            this.$message.error("获取任务详情失败");
          }
        })
        .catch((err) => {
          console.error("获取任务详情失败:", err);
          this.$message.error("获取任务详情失败");
        });
    },

    // 解析任务详情数据
    parseTaskDetail(taskData) {
      // 设置基本信息
      this.model.name = taskData.name || "";
      this.model.enableDelayedUpload = taskData.enableDelayedUpload || "";
      this.model.type = taskData.type || "";
      this.model.projectName = taskData.authId || "";
      this.model.uploadType = taskData.uploadType || "";
      this.model.id = taskData.id || "";

      // 根据taskGroups长度判断分组模式
      if (taskData.taskGroups && taskData.taskGroups.length > 1) {
        // 有分组模式
        this.tabPosition = "has";
        this.parseGroupedTask(taskData.taskGroups);
      } else {
        // 无分组模式
        this.tabPosition = "no";
        this.parseNoneGroupTask(taskData.taskGroups);
      }

      // 强制更新视图
      this.$forceUpdate();

      // 清除校验状态
      this.$nextTick(() => {
        if (this.$refs.form) {
          this.$refs.form.clearValidate();
        }
      });
      this.getStrategyList()
    },

    // 解析有分组任务数据
    parseGroupedTask(taskGroups) {
      // 重置分组数据
      this.model.group = [];
      this.model.otherGroup = [
        { strategy: '-1', percentage: 100 },
        { strategy: "", percentage: "" },
      ];

      // 处理普通任务组
      const normalGroups = taskGroups.filter(
        (group) => group.type === "NORMAL"
      );
      normalGroups.forEach((group, index) => {
        const newGroup = {
          condition: [],
          strategys: [],
        };

        // 处理参数条件
        if (group.paramDetails && group.paramDetails.length > 0) {
          group.paramDetails.forEach((param) => {
            newGroup.condition.push({
              institution: param.name,
              value: param.value ? param.value.split(",") : [],
            });
          });
        } else {
          newGroup.condition.push({
            institution: "",
            value: [],
          });
        }

        // 处理策略
        if (group.details && group.details.length > 0) {
          group.details.forEach((detail) => {
            newGroup.strategys.push({
              strategy: detail.strategyId,
              percentage: Math.round(detail.rate * 100), // 转换为百分比
            });
          });
        } else {
          newGroup.strategys = [
            { strategy: '-1', percentage: 100 },
            { strategy: "", percentage: "" },
          ];
        }

        this.model.group.push(newGroup);
      });

      // 处理Other组
      const otherGroup = taskGroups.find((group) => group.type === "OTHER");
      if (otherGroup && otherGroup.details && otherGroup.details.length > 0) {
        this.model.otherGroup = otherGroup.details.map((detail) => ({
          strategy: detail.strategyId,
          percentage: Math.round(detail.rate * 100), // 转换为百分比
        }));
      }
    },

    // 解析无分组任务数据
    parseNoneGroupTask(taskGroups) {
      // 重置无分组数据
      this.model.noneGroup = [
        { strategy: '-1', percentage: 100 },
        { strategy: "", percentage: "" },
      ];

      // 处理无分组数据
      if (taskGroups && taskGroups.length > 0) {
        const firstGroup = taskGroups[0];
        if (firstGroup.details && firstGroup.details.length > 0) {
          this.model.noneGroup = firstGroup.details.map((detail) => ({
            strategy: detail.strategyId,
            percentage: Math.round(detail.rate * 100), // 转换为百分比
          }));
        }
      }
    },
    typeChange(e) {
      // 重置两个策略列表
      this.noneGroupStrategyList = [
        {
          id: '-1',
          strategyName: "空白对照",
          type: "BLANK",
        },
      ];
      this.groupStrategyList = [
        {
          id: '-1',
          strategyName: "空白对照",
          type: "BLANK",
        },
      ];
      this.getStrategyList(e);
    },
    groupChange(index, groupIndex, selectedInstitution) {
      // 当组标签（机构）改变时，清空当前条件的值选择
      const currentCondition = this.model.group[index].condition[groupIndex];
      currentCondition.value = [];

      // 如果是第一个条件改变，需要设置该任务组内其他条件为相同的组标签
      if (groupIndex === 0) {
        this.setOtherConditionsInGroup(index, selectedInstitution);
      }

      // 强制更新视图，确保其他任务组的选项也会更新
      this.$forceUpdate();
    },
    // 设置指定任务组内其他条件为相同机构
    setOtherConditionsInGroup(groupIndex, institutionName) {
      const group = this.model.group[groupIndex];
      const institutionData = this.groupList.find(
        (item) => item.paramKey === institutionName
      );

      if (institutionData) {
        // 设置第一个条件以外的所有条件为相同机构
        for (let i = 1; i < group.condition.length; i++) {
          group.condition[i].institution = institutionName;
          // 当机构改变时，清除对应的值，让用户重新选择
          group.condition[i].value = [];

          // 更新对应的totalList值
          if (this.totalList[groupIndex] && this.totalList[groupIndex][i]) {
            this.totalList[groupIndex][i].value =
              institutionData.value.split(",");
          }
        }
      }
    },
    getParamsList() {
      let data = {
        type: "TASK_GROUP",
      };
      getParamsList(data).then((res) => {
        // 每个分组 每个机构不一样的内容
        this.totalList = [
          [{ group: JSON.parse(JSON.stringify(res.data)), value: [] }],
        ];
        this.groupList = JSON.parse(JSON.stringify(res.data));
      });
    },
    getTenantList() {
      getTenantList().then((res) => {
        // console.log(res, 'getTenantList');
        this.tenantList = res.data;
      });
    },
    getStrategyList(type) {
      let data = {
        authId: this.model.projectName,
        type: this.model.type,
      };
      getStrategyList(data).then((res) => {
        // 同时更新两个策略列表
        this.noneGroupStrategyList = this.noneGroupStrategyList.concat(
          res.data
        );
        this.groupStrategyList = this.groupStrategyList.concat(res.data);
        this.$emit("getStrategyList", JSON.parse(JSON.stringify(res.data)));
      });
    },
    addCondition(index, groupIndex) {
      this.model.group[index].condition.push({
        institution: "", // 新条件的机构保持为空，让用户自己选择
        value: [], // 新条件的值保持为空数组，让用户自己选择
      });

      // 为新添加的条件初始化totalList
      if (!this.totalList[index]) {
        this.totalList[index] = [];
      }

      // 使用当前任务组的独立groupList
      const newConditionData = {
        group: JSON.parse(JSON.stringify(this.totalList[index][0].group)),
        value: [],
      };

      this.totalList[index].push(newConditionData);

      // 强制更新视图，确保新条件的选项也会更新
      this.$forceUpdate();
    },
    removeStragery(key, index, strategyIndex) {
      if (key === "group") {
        console.log(this.model[key][index].strategys, "this.model[key]");

        this.model[key][index].strategys.splice(strategyIndex, 1);
        if (this.model[key][index].strategys.length === 1) {
          this.model[key][index].strategys[0].percentage = 100;
        }
      } else {
        this.model[key].splice(index, 1);
        if (this.model[key].length === 1) {
          this.model[key][0].percentage = 100;
        }
      }
    },
    addStrategy(index) {
      this.model.group[index].strategys.push({
        strategy: "",
        percentage: "",
      });
    },
    delCondition(index, groupIndex) {
      if (this.model.group[index].condition.length === 1)
        return this.$message.error("需要保留一个标签");
      this.model.group[index].condition.splice(groupIndex, 1);
    },
    removeCondition(index, groupIndex) {
      this.model.group.splice(index, 1);
      // 删除对应的totalList数据
      this.totalList.splice(index, 1);
      // 强制更新视图，确保其他任务组的选项也会更新
      this.$forceUpdate();
    },
    addNoneGroupStrategy() {
      this.model.noneGroup.push({ strategy: "", percentage: "" });
    },
    addOtherStrategy() {
      this.model.otherGroup.push({ strategy: "", percentage: "" });
    },
    // 获取可用的institution选项（每个任务组独立，只排除当前任务组内已选择的组标签）
    getAvailableInstitutions(groupIndex, conditionIndex) {
      if (
        !this.totalList[groupIndex] ||
        !this.totalList[groupIndex][conditionIndex]
      ) {
        return this.groupList;
      }

      // 收集当前任务组内已选择的组标签
      const usedInstitutions = new Set();
      const currentGroup = this.model.group[groupIndex];

      // 只检查当前任务组内的条件
      for (let j = 0; j < currentGroup.condition.length; j++) {
        const condition = currentGroup.condition[j];
        // 排除当前条件
        if (condition.institution && j !== conditionIndex) {
          usedInstitutions.add(condition.institution);
        }
      }

      // 返回未被当前任务组使用的机构选项
      return this.totalList[groupIndex][conditionIndex].group.filter(
        (institution) => {
          return !usedInstitutions.has(institution.paramKey);
        }
      );
    },
    // 获取可用的value选项（排除其他任务组已选择的value）
    getAvailableValues(groupIndex, conditionIndex) {
      if (
        !this.totalList[groupIndex] ||
        !this.totalList[groupIndex][conditionIndex]
      ) {
        return [];
      }

      const currentGroup = this.model.group[groupIndex];
      const currentCondition = currentGroup.condition[conditionIndex];

      // 如果当前条件没有选择institution，返回空数组
      if (!currentCondition.institution) {
        return [];
      }

      // 获取当前institution对应的所有可选value
      const institutionData = this.groupList.find(
        (item) => item.paramKey === currentCondition.institution
      );
      if (!institutionData) {
        return [];
      }

      return institutionData.value.split(",");
    },
    // 处理value选择变化
    onValueChange(taskGroupIndex, conditionIndex, selectedValues) {
      if (!selectedValues || selectedValues.length === 0) return;

      this.model.group[taskGroupIndex].condition[conditionIndex].value =
        selectedValues;

      // 强制更新所有任务组的选项，确保其他任务组的选项也会更新
      this.$forceUpdate();
    },
    // 设置指定任务组内其他条件为相同值
    setOtherConditionsValue(groupIndex, value) {
      const group = this.model.group[groupIndex];

      // 设置第一个条件以外的所有条件为相同值
      for (let i = 1; i < group.condition.length; i++) {
        group.condition[i].value = value;
      }
    },
    // 获取可用的策略选项（只排除当前任务组中已选择的策略）
    getAvailableStrategies(groupIndex, strategyIndex) {
      if (!this.groupStrategyList || this.groupStrategyList.length === 0) {
        return [];
      }

      // 只收集当前任务组中已选择的策略ID（排除当前策略）
      const selectedStrategyIds = new Set();
      const currentGroup = this.model.group[groupIndex];
      currentGroup.strategys.forEach((strategy, idx) => {
        if (strategy.strategy && idx !== strategyIndex) {
          selectedStrategyIds.add(strategy.strategy);
        }
      });

      // 判断是否是第一轮新增策略（除了空白对照策略外，还没有其他策略）
      const hasOtherStrategies = currentGroup.strategys.some(
        (strategy, idx) => {
          return (
            idx !== 0 &&
            strategy.strategy &&
            strategy.strategy !== "" &&
            strategy.strategy !== '-1'
          );
        }
      );

      return this.groupStrategyList.filter((strategy) => {
        // 空白对照策略（id: -1）只能选择一次
        if (strategy.id === '-1') {
          // 如果空白对照已经被选择过，则不再显示
          return !selectedStrategyIds.has('-1');
        }

        // 只排除当前任务组中已选择的策略，允许不同任务组选择相同策略
        return !selectedStrategyIds.has(strategy.id);
      });
    },
    // 获取无分组模式可用的策略选项（只排除无分组中已选择的策略）
    getAvailableNoneGroupStrategies(strategyIndex) {
      if (
        !this.noneGroupStrategyList ||
        this.noneGroupStrategyList.length === 0
      ) {
        return [];
      }

      // 只收集当前无分组中已选择的策略ID（排除当前策略）
      const selectedStrategyIds = new Set();
      this.model.noneGroup.forEach((strategy, idx) => {
        if (strategy.strategy && idx !== strategyIndex) {
          selectedStrategyIds.add(strategy.strategy);
        }
      });

      return this.noneGroupStrategyList.filter((strategy) => {
        // 空白对照策略（id: -1）只能选择一次
        if (strategy.id === '-1') {
          // 如果空白对照已经被选择过，则不再显示
          return !selectedStrategyIds.has('-1');
        }

        // 只排除无分组中已选择的策略
        return !selectedStrategyIds.has(strategy.id);
      });
    },

    // 获取Other组可用的策略选项（只排除Other组中已选择的策略）
    getAvailableOtherStrategies(strategyIndex) {
      if (!this.groupStrategyList || this.groupStrategyList.length === 0) {
        return [];
      }

      // 只收集当前Other组中已选择的策略ID（排除当前策略）
      const selectedStrategyIds = new Set();
      this.model.otherGroup.forEach((strategy, idx) => {
        if (strategy.strategy && idx !== strategyIndex) {
          selectedStrategyIds.add(strategy.strategy);
        }
      });

      // 判断是否是第一轮新增策略（除了空白对照策略外，还没有其他策略）
      const hasOtherStrategies = this.model.otherGroup.some((strategy, idx) => {
        return (
          idx !== 0 &&
          strategy.strategy &&
          strategy.strategy !== "" &&
          strategy.strategy !== '-1'
        );
      });

      return this.groupStrategyList.filter((strategy) => {
        // 空白对照策略（id: -1）只能选择一次
        if (strategy.id === '-1') {
          // 如果空白对照已经被选择过，则不再显示
          return !selectedStrategyIds.has('-1');
        }

        // 只排除Other组中已选择的策略，允许Other组和任务组选择相同策略
        return !selectedStrategyIds.has(strategy.id);
      });
    },
    // 更新任务组策略百分比
    updateStrategyPercentage(groupIndex, strategyIndex, value) {
      const group = this.model.group[groupIndex];
      const strategies = group.strategys;

      // 空白对照策略不能手动修改，直接返回
      if (strategyIndex === 0) {
        return;
      }

      // 确保输入值在0-100范围内
      let percentage = Math.max(0, Math.min(100, parseInt(value) || 0));

      // 更新当前策略的百分比
      strategies[strategyIndex].percentage = percentage;

      // 调整空白对照策略的百分比
      this.adjustBlankControlForGroup(groupIndex);
    },
    // 更新无分组策略百分比
    updateNoneGroupStrategyPercentage(strategyIndex, value) {
      const strategies = this.model.noneGroup;

      // 空白对照策略不能手动修改，直接返回
      if (strategyIndex === 0) {
        return;
      }

      // 确保输入值在0-100范围内
      let percentage = Math.max(0, Math.min(100, parseInt(value) || 0));

      // 更新当前策略的百分比
      strategies[strategyIndex].percentage = percentage;

      // 调整空白对照策略的百分比
      this.adjustBlankControlForNoneGroup();
    },

    // 更新Other组策略百分比
    updateOtherStrategyPercentage(strategyIndex, value) {
      const strategies = this.model.otherGroup;

      // 空白对照策略不能手动修改，直接返回
      if (strategyIndex === 0) {
        return;
      }

      // 确保输入值在0-100范围内
      let percentage = Math.max(0, Math.min(100, parseInt(value) || 0));

      // 更新当前策略的百分比
      strategies[strategyIndex].percentage = percentage;

      // 调整空白对照策略的百分比
      this.adjustBlankControlForOtherGroup();
    },
    // 获取任务组总百分比
    getGroupTotalPercentage(groupIndex) {
      const strategies = this.model.group[groupIndex].strategys;
      return strategies.reduce((sum, strategy) => {
        return sum + (parseInt(strategy.percentage) || 0);
      }, 0);
    },
    // 获取无分组总百分比
    getNoneGroupTotalPercentage() {
      return this.model.noneGroup.reduce((sum, strategy) => {
        return sum + (parseInt(strategy.percentage) || 0);
      }, 0);
    },

    // 获取Other组总百分比
    getOtherGroupTotalPercentage() {
      return this.model.otherGroup.reduce((sum, strategy) => {
        return sum + (parseInt(strategy.percentage) || 0);
      }, 0);
    },
    // 调整任务组中空白对照策略的百分比
    adjustBlankControlForGroup(groupIndex) {
      const strategies = this.model.group[groupIndex].strategys;
      const otherStrategiesTotal = strategies
        .filter(
          (strategy, idx) =>
            idx !== 0 &&
            strategy.percentage &&
            strategy.percentage !== "" &&
            parseInt(strategy.percentage) > 0
        )
        .reduce(
          (sum, strategy) => sum + (parseInt(strategy.percentage) || 0),
          0
        );

      const blankControlPercentage = Math.max(0, 100 - otherStrategiesTotal);
      strategies[0].percentage = blankControlPercentage;
    },
    // 调整无分组中空白对照策略的百分比
    adjustBlankControlForNoneGroup() {
      const strategies = this.model.noneGroup;
      const otherStrategiesTotal = strategies
        .filter(
          (strategy, idx) =>
            idx !== 0 &&
            strategy.percentage &&
            strategy.percentage !== "" &&
            parseInt(strategy.percentage) > 0
        )
        .reduce(
          (sum, strategy) => sum + (parseInt(strategy.percentage) || 0),
          0
        );

      const blankControlPercentage = Math.max(0, 100 - otherStrategiesTotal);
      strategies[0].percentage = blankControlPercentage;
    },

    // 调整Other组中空白对照策略的百分比
    adjustBlankControlForOtherGroup() {
      const strategies = this.model.otherGroup;
      const otherStrategiesTotal = strategies
        .filter(
          (strategy, idx) =>
            idx !== 0 &&
            strategy.percentage &&
            strategy.percentage !== "" &&
            parseInt(strategy.percentage) > 0
        )
        .reduce(
          (sum, strategy) => sum + (parseInt(strategy.percentage) || 0),
          0
        );

      const blankControlPercentage = Math.max(0, 100 - otherStrategiesTotal);
      strategies[0].percentage = blankControlPercentage;
    },
    // 策略选择变化时的处理
    onStrategyChange(groupIndex) {
      this.$nextTick(() => {
        // 重新计算指定组的空白对照策略
        this.adjustBlankControlForGroup(groupIndex);
        // 同时重新计算Other组
        this.adjustBlankControlForOtherGroup();
      });
    },
    // 无分组策略选择变化时的处理
    onNoneGroupStrategyChange() {
      this.$nextTick(() => {
        this.adjustBlankControlForNoneGroup();
      });
    },

    // Other组策略选择变化时的处理
    onOtherStrategyChange() {
      this.$nextTick(() => {
        this.adjustBlankControlForOtherGroup();
      });
    },
    // 表单校验方法
    validateForm() {
      return new Promise((resolve, reject) => {
        // 基础字段校验
        this.$refs.form.validate((valid) => {
          if (!valid) {
            reject("基础字段校验失败");
            return;
          }
          // 根据当前模式进行校验
          if (this.tabPosition === "no") {
            // 无分组模式校验
            const noneGroupValidation = this.validateNoneGroup();
            if (!noneGroupValidation.valid) {
              this.$message.error(noneGroupValidation.message);
              reject(noneGroupValidation.message);
              return;
            }
          } else {
            // 有分组模式校验
            const groupValidation = this.validateGroups();
            if (!groupValidation.valid) {
              this.$message.error(groupValidation.message);
              reject(groupValidation.message);
              return;
            }

            const otherGroupValidation = this.validateOtherGroup();
            if (!otherGroupValidation.valid) {
              this.$message.error(otherGroupValidation.message);
              reject(otherGroupValidation.message);
              return;
            }
          }

          resolve(true);
        });
      });
    },
    // 校验任务组
    validateGroups() {
      if (this.model.group.length === 0) {
        return { valid: true };
      }

      for (let i = 0; i < this.model.group.length; i++) {
        const group = this.model.group[i];

        // 校验条件 - 所有条件都必须填写
        for (let j = 0; j < group.condition.length; j++) {
          const condition = group.condition[j];
          if (!condition.institution || !condition.value.length) {
            return {
              valid: false,
              message: `任务组${i + 1}的条件${j + 1}未完整填写`,
            };
          }
        }

        // 校验策略 - 所有策略都必须选择（除了空白对照）
        for (let k = 0; k < group.strategys.length; k++) {
          const strategy = group.strategys[k];
          if (k === 0) {
            // 空白对照策略必须存在
            if (strategy.strategy !== '-1') {
              return {
                valid: false,
                message: `任务组${i + 1}的空白对照策略不能修改`,
              };
            }
          } else {
            // 其他策略必须选择
            if (!strategy.strategy || strategy.strategy === "") {
              return {
                valid: false,
                message: `任务组${i + 1}的策略${k}必须选择`,
              };
            }
            // 百分比必须填写
            if (strategy.percentage === "") {
              return {
                valid: false,
                message: `任务组${i + 1}的策略${k}百分比必须填写`,
              };
            }
          }
        }

        // 校验百分比总和
        const totalPercentage = this.getGroupTotalPercentage(i);
        if (totalPercentage !== 100) {
          return {
            valid: false,
            message: `任务组${
              i + 1
            }的百分比总和必须等于100%，当前为${totalPercentage}%`,
          };
        }
      }

      return { valid: true };
    },
    // 校验任务组条件一致性
    validateGroupConsistency() {
      // 检查每个任务组内的条件是否一致
      for (let i = 0; i < this.model.group.length; i++) {
        const group = this.model.group[i];
        if (group.condition.length > 1) {
          const firstCondition = group.condition[0].institution;
          if (firstCondition) {
            // 检查该任务组内的其他条件是否与第一个条件一致
            for (let j = 1; j < group.condition.length; j++) {
              const currentCondition = group.condition[j].institution;
              if (currentCondition && currentCondition !== firstCondition) {
                return {
                  valid: false,
                  message: `任务组${i + 1}的条件${
                    j + 1
                  }必须与条件1保持一致，当前选择的是"${currentCondition}"，应该选择"${firstCondition}"`,
                };
              }
            }
          }
        }
      }

      return { valid: true };
    },
    // 校验无分组
    validateNoneGroup() {
      // 校验所有策略都必须选择（除了空白对照）
      for (let i = 0; i < this.model.noneGroup.length; i++) {
        const strategy = this.model.noneGroup[i];
        if (i === 0) {
          // 空白对照策略必须存在
          if (strategy.strategy !== '-1') {
            return {
              valid: false,
              message: "无分组的空白对照策略不能修改",
            };
          }
        } else {
          // 其他策略必须选择
          if (!strategy.strategy || strategy.strategy === "") {
            return {
              valid: false,
              message: `无分组的策略${i}必须选择`,
            };
          }
          // 百分比必须填写
          if (strategy.percentage === "") {
            return {
              valid: false,
              message: `无分组的策略${i}百分比必须填写`,
            };
          }
        }
      }

      const totalPercentage = this.getNoneGroupTotalPercentage();
      if (totalPercentage !== 100) {
        return {
          valid: false,
          message: `无分组的百分比总和必须等于100%，当前为${totalPercentage}%`,
        };
      }

      return { valid: true };
    },
    // 校验Other组
    validateOtherGroup() {
      // 校验所有策略都必须选择（除了空白对照）
      for (let i = 0; i < this.model.otherGroup.length; i++) {
        const strategy = this.model.otherGroup[i];
        if (i === 0) {
          // 空白对照策略必须存在
          if (strategy.strategy !== '-1') {
            return {
              valid: false,
              message: "Other组的空白对照策略不能修改",
            };
          }
        } else {
          // 其他策略必须选择
          if (!strategy.strategy || strategy.strategy === "") {
            return {
              valid: false,
              message: `Other组的策略${i}必须选择`,
            };
          }
          // 百分比必须填写
          if (strategy.percentage === "") {
            return {
              valid: false,
              message: `Other组的策略${i}百分比必须填写`,
            };
          }
        }
      }

      const totalPercentage = this.getOtherGroupTotalPercentage();
      if (totalPercentage !== 100) {
        return {
          valid: false,
          message: `Other组的百分比总和必须等于100%，当前为${totalPercentage}%`,
        };
      }

      return { valid: true };
    },
    // 重置表单
    resetForm() {
      this.$refs.form.resetFields();
      this.model.group = [];
      this.model.otherGroup = [
        { strategy: '-1', percentage: 100 },
        { strategy: "", percentage: "" },
      ];
    },
    // 获取表单数据（供外部调用）
    getFormData() {
      return this.model;
    },
    // 设置表单数据（供外部调用）
    setFormData(data) {
      this.model = { ...this.model, ...data };
    },
  },
  mounted() {
    // this.getParamsList()
    // this.getStrategyList()
    // 初始化时重新计算所有组的空白对照策略
    this.$nextTick(() => {
      this.model.group.forEach((group, groupIndex) => {
        this.adjustBlankControlForGroup(groupIndex);
      });
      this.adjustBlankControlForNoneGroup();
      this.adjustBlankControlForOtherGroup();
    });
  },
};
</script>
<style lang="scss">
.setting {

  .left-select {
    .el-input__inner {
      width: 120px;
      border-radius: 2px 2px 2px 2px;
      border: 1px solid #d9d9d9;
    }
  }
  .left-input {
    .el-input__inner {
      width: 200px;
      border-radius: 2px 2px 2px 2px;
      border: 1px solid #d9d9d9;
    }
  }
  .strategy-select {
    width: 300px !important;
    .el-input {
      width: 100% !important;
    }
    .el-input__inner {
      width: 100% !important;
      border-radius: 2px 2px 2px 2px;
      border: 1px solid #d9d9d9;
    }
  }
  .right-input {
    margin-left: 10px;
    width: 100px;
  }
  .right-select {
    width: 176px;
    border-radius: 2px 2px 2px 2px;
    // border: 1px solid #d9d9d9;
  }
  .el-form-item {
    width: auto;
  }
  .el-input-group__append {
    padding: 0 10px !important;
  }
  .el-radio-button.is-active
    .el-radio-button__original-radio:not(:disabled)
    + .el-radio-button__inner {
    background-color: #287a64;
  }
  .el-checkbox__input.is-checked .el-checkbox__inner {
    background-color: #67c23a !important;
    color: #67c23a;
  }
}
.op-item {
  display: flex;
  box-sizing: border-box;
  .icon {
    width: 30px;
    height: 30px;
    cursor: pointer;
    margin-left: 4px;
    border: 1px solid #d9d9d9;
    border-radius: 4px;
    font-size: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}
.checked {
  padding: 8px;
  padding-left: 10;
  width: 320px;
  background-color: #07816a;
  border-radius: 10px;
}
.strategy {
  .el-form-item__label{
    font-weight: 700;
  }
  .bottom {
    width: 320px;
    padding-bottom: 20px;
    border-bottom: 1px dashed #ccc;
  }
  .btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 320px;
    cursor: pointer;
    // padding: 10px 0;
    background: #ffffff;
    box-shadow: 0px 2px 0px 0px rgba(0, 0, 0, 0.02);
    border-radius: 2px 2px 2px 2px;
    border: 1px dashed #07816a;
    color: #07816a;
    span {
      margin-right: 10px;
    }
  }
}
.primart {
  width: 320px;
}
.percentage-total {
  margin-bottom: 10px;
  font-size: 14px;
  color: #606266;
  .error-text {
    color: #f56c6c;
    font-weight: bold;
  }
  .success-text {
    color: #67c23a;
    font-weight: bold;
    margin-left: 5px;
  }
}
</style>