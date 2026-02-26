<template>
  <el-dialog
    :title="title"
    v-model="show"
    width="90%"
    class="custom-dialog strategy-dialog"
    :class="{ show: show }"
    :before-close="handleClose"
    :modal="true"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    :show-close="true"
    :center="false"
    @open="open"
    :append-to-body="true"
  >
    <div class="dialog-content">
      <!-- 策略基本信息 -->
      <div class="strategy-header">
        <el-form
          :model="strategyForm"
          label-width="120px"
          class="strategy-form"
        >
          <el-form-item label="项目名称:" required>
            <el-select
              v-model="strategyForm.projectName"
              :disabled="type === 'view'"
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
          <el-form-item label="策略名称:" required>
            <el-tooltip
              :content="strategyForm.name"
              placement="top"
              :disabled="!isOverflow"
            >
              <el-input
                v-model="strategyForm.name"
                placeholder="请输入"
                class="ellipsis-input"
                style="width: 200px"
                maxlength="100"
                :disabled="type === 'view'"
                @input="checkOverflow"
                @blur="trimInput('name')"
                ref="inputRef"
              >
              </el-input>
            </el-tooltip>
          </el-form-item>
          <el-form-item label="策略类型:" required>
            <el-select
              v-model="strategyForm.type"
              placeholder="请选择策略类型"
              style="width: 200px"
              :disabled="type === 'view'"
            >
              <el-option
                :label="item.label"
                :value="item.value"
                v-for="(item, index) in typeList"
                :key="index"
              ></el-option>
            </el-select>
          </el-form-item>
        </el-form>
        <div class="header-actions" style="color: red">
          <i class="el-icon-warning-outline"></i>
          提示：建议机器人和IVR触达方式两轮需要间隔15分钟以上
        </div>
      </div>

      <div class="main-content">
        <!-- 左侧配置面板 -->
        <div class="config-panel">
          <div class="config-section">
            <h3>用户群体</h3>
            <div class="config-item" v-if="type != 'add'">
              <div class="label">轮次id</div>
              <el-input
                style="width: 200px"
                disabled
                v-model="strategyForm.roundId"
              ></el-input>
            </div>
            <div class="config-item">
              <label> Luna标签 </label>
              <el-select
                v-model="strategyForm.lunaLabel"
                style="width: 200px"
                :disabled="type === 'view' || currentRound === 1 || !strategyForm.type"
                multiple
                :placeholder="'请选择标签'"
                @change="handleLunaLabelChange"
              >
                <el-option
                  v-for="(item, index) in getAvailableLunaLabels"
                  :key="index"
                  :label="item.name"
                  :value="item.label"
                ></el-option>
              </el-select>
            </div>
            <div class="config-item">
              <span>参数设置</span>
              <el-button
                icon="el-icon-setting"
                @click="setParams"
                circle
                size="small"
                style="margin-left: 10px"
                :disabled="type === 'view'"
              ></el-button>
            </div>
            <div
              class="config-item"
              v-for="(item, index) in currentNodeParams"
              :key="index"
            >
              <el-checkbox
                v-model="item.showLabel"
                :label="true"
                @change="handleParamCheckboxChange(index, $event)"
                :disabled="type === 'view'"
                >{{ item.paramKey }}</el-checkbox
              >
              <el-select
                v-model="item.valueLabel"
                v-if="item.showLabel"
                style="width: 200px"
                @change="handleParamSelectChange(index, $event)"
                :disabled="type === 'view'"
                multiple
                :collapse-tags="false"
                :placeholder="'请选择值'"
              >
                <el-option
                  :label="value"
                  v-for="(value, valueIndex) in item.list"
                  :key="valueIndex"
                  :value="value"
                ></el-option>
              </el-select>
            </div>
          </div>
          <div class="config-section">
            <h3>触达方式</h3>
            <div class="config-item">
              <label>触达电话:</label>
              <el-select
                v-model="strategyForm.phoneType"
                style="width: 140px"
                :disabled="type === 'view'"
              >
                <el-option
                  :label="item.label"
                  :value="item.value"
                  v-for="(item, index) in phoneList"
                  :key="index"
                ></el-option>
              </el-select>
            </div>
            <div class="config-item">
              <label>触达方式:</label>
              <el-select
                v-model="strategyForm.method"
                style="width: 140px"
                :disabled="type === 'view'"
              >
                <el-option
                  :label="item.label"
                  :value="item.value"
                  v-for="(item, index) in methodsList"
                  :key="index"
                  @change="changeMethods"
                ></el-option>
              </el-select>
            </div>
            <div class="config-item">
              <label>机器人名称:</label>
              <el-select
                v-model="strategyForm.robotName"
                filterable
                style="width: 140px"
                :disabled="type === 'view'"
              >
                <el-option
                  :label="item.name"
                  :value="item.id"
                  v-for="(item, index) in robotList"
                  :key="index"
                >
                </el-option>
              </el-select>
            </div>
          </div>

          <div class="config-section">
            <h3>触达时间</h3>
            <div class="config-item">
              <label>时间类型:</label>
              <el-select
                v-model="strategyForm.timeType"
                style="width: 140px"
                @change="strategyForm.startTime = ''"
                :disabled="currentRound > 1 || type === 'view'"
                :placeholder="
                  currentRound > 1 ? '跟随第一轮设置' : '请选择时间'
                "
              >
                <el-option
                  :label="item.label"
                  :value="item.value"
                  v-for="(item, index) in timeList"
                  :key="index"
                ></el-option>
              </el-select>
            </div>
            <div v-if="strategyForm.timeType === 'interval_f'">
              <div class="config-item">
                <label>开始时间:</label>
                <el-select
                  v-model="strategyForm.startTimeList"
                  style="width: 200px"
                  :disabled="type === 'view'"
                >
                  <el-option
                    :label="item.label"
                    :value="item.value"
                    v-for="(item, index) in startTimeList"
                    :key="index"
                  ></el-option>
                </el-select>
              </div>
              <div class="config-item">
                <label>间隔时间:</label>
                <div class="config-item" style="width: auto">
                  <el-input
                    v-model="strategyForm.startTime"
                    type="number"
                    :precision="0"
                    :step="1"
                    style="width: 120px"
                    :disabled="type === 'view'"
                    @blur="trimInput('startTime')"
                    controls-position="right"
                    @input="validatePositiveNumber('startTime', $event)"
                    size="small"
                  ></el-input>
                  <span class="unit-label">分钟</span>
                </div>
              </div>
              <div class="config-item">
                <label>有效时段</label>
                <div class="config-item" style="width: auto">
                  <el-time-picker
                    v-model="strategyForm.invalidStartTime"
                    value-format="HH:mm:ss"
                    class="invalidTime"
                    :disabled="type === 'view'"
                    format="HH:mm"
                    @change="handleInvalidStartTimeChange"
                  >
                  </el-time-picker>
                  ~
                  <el-time-picker
                    value-format="HH:mm:ss"
                    class="invalidTime"
                    :disabled="type === 'view'"
                    v-model="strategyForm.invalidEndTime"
                    format="HH:mm"
                    @change="handleInvalidEndTimeChange"
                  >
                  </el-time-picker>
                </div>
              </div>
              <div class="config-item">
                <el-checkbox
                  v-model="strategyForm.invalidDelayCall"
                  :disabled="type === 'view'"
                  >有效时间之后推送案件延迟第二天呼</el-checkbox
                >
              </div>
            </div>
            <div v-else>
              <div class="config-item">
                <label>开始时间:</label>
                <el-time-picker
                  v-model="strategyForm.startTime"
                  value-format="HH:mm:ss"
                  format="HH:mm"
                  style="width: 140px"
                  :disabled="type === 'view'"
                  @change="handleStartTimeChange"
                ></el-time-picker>
              </div>
              <div class="config-item">
                <label>结束时间:</label>
                <el-time-picker
                  v-model="strategyForm.endTime"
                  value-format="HH:mm:ss"
                  format="HH:mm"
                  style="width: 140px"
                  :disabled="type === 'view'"
                  @change="handleEndTimeChange"
                ></el-time-picker>
              </div>
            </div>
          </div>

          <div
            class="config-section"
            v-if="!['WhatsApp', '短信'].includes(strategyForm.method)"
          >
            <h3>重拨设置</h3>
            <div class="config-item">
              <label>重拨间隔:</label>
              <div class="config-item" style="width: auto">
                <el-input
                  v-model="strategyForm.interval"
                  type="number"
                  :precision="0"
                  :step="1"
                  style="width: 120px"
                  :disabled="type === 'view'"
                  @blur="trimInput('interval')"
                  controls-position="right"
                  @input="validatePositiveNumber('interval', $event)"
                  size="small"
                ></el-input>
                <span class="unit-label">分钟</span>
                <el-tooltip placement="top">
                  <template #content>
                    <div>重拨间隔为外呼未接时重拨间隔的时间</div>
                  </template>
                  <i class="el-icon-question help-icon"></i>
                </el-tooltip>
              </div>
            </div>
            <div class="config-item">
              <label>最大重拨数:</label>
              <div>
                <el-input
                  v-model="strategyForm.maxCount"
                  :min="-999"
                  :max="999"
                  type="number"
                  :precision="0"
                  :step="1"
                  style="width: 120px"
                  :disabled="type === 'view'"
                  @blur="trimInput('maxCount')"
                  @input="validatePositiveNumber('maxCount', $event)"
                  controls-position="right"
                  size="small"
                ></el-input>
                <span class="unit-label">次</span>
              </div>
            </div>
          </div>

          <div class="config-section">
            <h3>号码打散</h3>
            <div class="config-item">
              <el-checkbox
                v-model="strategyForm.sameNumberNotSimultaneous"
                :disabled="currentRound > 1 || type === 'view'"
                >相同号码不同时外呼</el-checkbox
              >
              <span
                v-if="currentRound > 1"
                style="color: #999; font-size: 12px; margin-left: 10px"
                >跟随第一轮设置</span
              >
            </div>
          </div>
        </div>

        <!-- 右侧思维导图 -->
        <div class="mindmap-panel">
          <div class="mindmap-container" ref="mindmapContainer">
            <div class="mindmap-svg" ref="mindmapSvg" @click="handleBlankClick">
              <svg :width="svgWidth" :height="svgHeight">
                <!-- 定义tooltip -->
                <defs>
                  <filter
                    id="tooltip-shadow"
                    x="-50%"
                    y="-50%"
                    width="200%"
                    height="200%"
                  >
                    <feDropShadow
                      dx="2"
                      dy="2"
                      stdDeviation="3"
                      flood-color="rgba(0,0,0,0.3)"
                    />
                  </filter>
                </defs>

                <!-- 连接线 -->
                <g class="connections">
                  <path
                    v-for="(connection, index) in connections"
                    :key="index"
                    :d="connection.path"
                    stroke="#ddd"
                    stroke-width="2"
                    fill="none"
                    marker-end="url(#arrowhead)"
                  />
                  <!-- 自定义连接线 -->
                  <path
                    v-for="(connection, index) in customConnections"
                    :key="'custom-' + index"
                    :d="connection.path"
                    stroke="#ff6b6b"
                    stroke-width="3"
                    fill="none"
                    marker-end="url(#custom-arrowhead)"
                    class="custom-connection"
                    @click="deleteCustomConnection(index)"
                  />
                  <!-- 连接预览线 -->
                  <path
                    v-if="connectionPreview"
                    :d="connectionPreview"
                    stroke="#1890ff"
                    stroke-width="2"
                    fill="none"
                    stroke-dasharray="5,5"
                    class="connection-preview"
                  />
                </g>
                <!-- 开始节点 -->
                <g class="start-node" @mousedown="startDragStartNode($event)">
                  <circle
                    cx="500"
                    cy="50"
                    r="20"
                    fill="#52c41a"
                    stroke="#389e0d"
                    stroke-width="2"
                  />
                  <text
                    x="500"
                    y="55"
                    text-anchor="middle"
                    fill="#fff"
                    font-size="12"
                    font-weight="bold"
                  >
                    开始
                  </text>
                </g>

                <!-- 节点 -->
                <g class="nodes">
                  <g
                    v-for="node in allNodes"
                    :key="node.id"
                    :transform="`translate(${node.x}, ${node.y})`"
                    class="node-group"
                    :class="{
                      active: node.id === selectedNodeId,
                      dragging:
                        isDragging && dragNode && dragNode.id === node.id,
                    }"
                    @click.stop="selectNode(node)"
                    @mousedown="startDrag($event, node)"
                    @mouseenter="onNodeHover(node)"
                    @mouseleave="onNodeLeave(node)"
                  >
                    <!-- 节点背景 -->
                    <rect
                      :width="node.width"
                      :height="node.height"
                      :rx="8"
                      :ry="8"
                      :fill="node.id === selectedNodeId ? '#e6f7ff' : '#fff'"
                      :stroke="
                        node.id === selectedNodeId ? '#1890ff' : '#d9d9d9'
                      "
                      stroke-width="2"
                    />
                    <!-- 节点内容 -->
                    <!-- 节点详情 -->

                    <text
                      v-for="(detail, index) in node.details"
                      :key="index"
                      :x="10"
                      style="margin-bottom: 10px"
                      :y="35 + index * 20"
                      class="node-detail"
                      :title="
                        detail.fullValue
                          ? `${detail.key}: ${detail.fullValue}`
                          : `${detail.key}: ${detail.value}`
                      "
                      @mouseenter="showTooltip($event, detail, node)"
                      @mouseleave="hideTooltip"
                    >
                      {{ getTruncatedText(detail, node.width) }}
                    </text>
                    <!-- 操作按钮 -->
                    <g class="node-actions" v-if="type !== 'view'">
                      <circle
                        :cx="node.width - 15"
                        cy="15"
                        r="8"
                        v-if="node.round != 1"
                        fill="#fff"
                        stroke="#ddd"
                        @click.stop="copyNode(node)"
                        class="action-btn"
                      />
                      <text
                        :x="node.width - 15"
                        :y="19"
                        text-anchor="middle"
                        v-if="node.round != 1"
                        class="action-icon"
                        @click.stop="copyNode(node)"
                      >
                        📋
                      </text>
                      <circle
                        :cx="node.width - 15"
                        cy="35"
                        r="8"
                        fill="#fff"
                        stroke="#ddd"
                        v-if="node.round != 1"
                        @click.stop="deleteNode(node)"
                        class="action-btn"
                      />
                      <text
                        :x="node.width - 15"
                        :y="39"
                        text-anchor="middle"
                        class="action-icon"
                        v-if="node.round != 1"
                        @click.stop="deleteNode(node)"
                      >
                        🗑️
                      </text>
                      <!-- 连接按钮 -->
                      <circle
                        :cx="node.width - 15"
                        cy="55"
                        r="8"
                        fill="#fff"
                        stroke="#1890ff"
                        @click.stop="startConnection(node)"
                        class="action-btn connect-btn"
                      />
                      <text
                        :x="node.width - 15"
                        :y="59"
                        text-anchor="middle"
                        class="action-icon"
                        @click.stop="startConnection(node)"
                      >
                        🔗
                      </text>
                    </g>
                    <!-- 添加子节点按钮 -->
                    <circle
                      v-if="type !== 'view'"
                      :cx="node.width / 2"
                      :cy="node.height + 10"
                      r="12"
                      :fill="canAddNewRound ? '#1890ff' : '#d9d9d9'"
                      @click.stop="addChildNode(node)"
                      class="add-btn"
                      :class="{ disabled: !canAddNewRound }"
                    />
                    <text
                      v-if="type !== 'view'"
                      :x="node.width / 2"
                      :y="node.height + 15"
                      text-anchor="middle"
                      fill="#fff"
                      class="add-icon"
                      @click.stop="addChildNode(node)"
                    >
                      +
                    </text>
                  </g>
                </g>
                <!-- 箭头标记 -->
                <defs>
                  <marker
                    id="arrowhead"
                    markerWidth="15"
                    markerHeight="10"
                    refX="13"
                    refY="5"
                    orient="auto"
                    markerUnits="userSpaceOnUse"
                  >
                    <polygon
                      points="0 0, 15 5, 0 10"
                      fill="#ddd"
                      stroke="#ddd"
                      stroke-width="0.5"
                    />
                  </marker>
                  <marker
                    id="custom-arrowhead"
                    markerWidth="15"
                    markerHeight="10"
                    refX="13"
                    refY="5"
                    orient="auto"
                    markerUnits="userSpaceOnUse"
                  >
                    <polygon
                      points="0 0, 15 5, 0 10"
                      fill="#ff6b6b"
                      stroke="#ff6b6b"
                      stroke-width="0.5"
                    />
                  </marker>
                </defs>

                <!-- Tooltip显示 - 放在最后确保在最上层 -->
                <g v-if="showTooltipFlag" class="tooltip-group">
                  <rect
                    :x="tooltip.x"
                    :y="tooltip.y"
                    :width="tooltip.width"
                    :height="tooltip.height"
                    rx="8"
                    ry="8"
                    fill="#333"
                    fill-opacity="0.95"
                    filter="url(#tooltip-shadow)"
                    class="tooltip-bg"
                  />
                  <text
                    :x="tooltip.x + 10"
                    :y="tooltip.y + 20"
                    class="tooltip-text"
                    fill="#fff"
                    font-size="12"
                  >
                    {{ tooltip.content }}
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleClose" :disabled="loading">
          {{ type === "view" ? "关闭" : "取消" }}
        </el-button>
        <el-button
          type="primary"
          @click="saveStrategy"
          v-if="type !== 'view'"
          :loading="loading"
          :disabled="loading"
        >
          {{ loading ? "提交中..." : "确认" }}
        </el-button>
      </span>
    </template>
    <TaskGroupSettings
      v-model="taskGroupSettingsShow"
      @close="getParamsList"
      type="STRATEGY"
    ></TaskGroupSettings>
  </el-dialog>
</template>

<script>
import TaskGroupSettings from "../components/TaskGroupSettings.vue";
import taskOpions from "@/options/task";
import {
  getParamsList,
  getTenantList,
} from "@/pages/CallManagement/OutreachTasks/lib";
import { getStrateryDetail } from "@/pages/CallManagement/OutreachStrategies/lib";
import {
  getLunaLabel,
  getRobotList,
  addStratery,
  editStratery,
} from "@/pages/CallManagement/OutreachStrategies/lib";
import { trimInput } from "@/utils/inputUtils";
export default {
  name: "AddStrategy",
  components: { TaskGroupSettings },
  props: {
    modelValue: { type: Boolean, default: false },
    type: { type: String, default: "add" },
    id: {},
  },
  data() {
    return {
      strategyForm: {
        name: "",
        projectName: "",
        type: "",
        lunaLabel: ["ALL"],
        phoneType: "",
        method: "",
        robotName: "",
        timeType: "",
        startTime: "",
        startTimeList: "null",
        endTime: "",
        interval: null,
        maxCount: null,
        sameNumberNotSimultaneous: "",
        invalidDelayCall: false,
        invalidStartTime: "",
        invalidEndTime: "",
        roundId: "",
      },
      isOverflow: false,
      title: "新增策略",
      tenantList: [],
      loading: false, // 提交loading状态
      typeList: taskOpions.typeList,
      statusList: taskOpions.statusList,
      phoneList: taskOpions.phoneList,
      methodsList: taskOpions.methodsList,
      startTimeList: taskOpions.startTimeList,
      timeList: taskOpions.timeList,
      paramsList: [],
      robotList: [],
      taskGroupSettingsShow: false,
      isDragging: false,
      labelList: [],
      // 思维导图数据
      selectedNodeId: 13244,
      currentRound: 1, // 当前轮次
      svgWidth: 1000,
      svgHeight: 1000,
      // 所有节点的扁平数组（用于显示）
      nodes: [
        {
          id: 13244,
          x: 360,
          y: 120,
          width: 280,
          height: 160,
          round: 1,
          details: [],
          children: [],
          data: [],
        },
      ],
      // 防止循环更新的标志
      isUpdatingNodeDetails: false,
      // 强制更新计算属性的标志
      forceUpdateParams: 0,
      // Tooltip相关数据
      showTooltipFlag: false,
      tooltip: {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        content: "",
      },
      // 开始节点位置
      startNodePosition: {
        x: 500,
        y: 50,
      },
      // 自定义连接关系
      customConnections: [],
      // 连接拖拽状态
      isConnecting: false,
      connectionStart: null,
      connectionPreview: null,
    };
  },
  computed: {
    show: {
      get() {
        return this.modelValue;
      },
      set(v) {
        this.$emit("update:modelValue", v);
        if (v) {
          // 对话框显示时重新计算尺寸
          this.$nextTick(() => {
            this.updateSvgSize();
          });
        }
      },
    },
    allNodes() {
      return this.nodes;
    },
    selectedNode() {
      return this.nodes.find((node) => node.id === this.selectedNodeId);
    },
    // 获取可用的Luna标签（第一轮只能选择ALL）
    getAvailableLunaLabels() {
      // 其他轮次可以选择所有标签
      return this.labelList;
    },
    // 当前节点的参数配置
    currentNodeParams() {
      // 依赖强制更新标志，确保计算属性能正确更新
      this.forceUpdateParams;
      // 如果参数列表还没有加载，返回空数组
      if (!this.paramsList || this.paramsList.length === 0) {
        return [];
      }
      if (!this.selectedNode) {
        // 如果没有选中节点，返回默认参数配置
        return this.paramsList.map((param) => ({
          paramKey: param.paramKey,
          list: [...param.list],
          showLabel: false,
          valueLabel: [],
        }));
      }
      // 确保节点有data字段
      if (!this.selectedNode.data) {
        this.selectedNode.data = {};
      }
      // 确保节点有paramsList字段
      if (!this.selectedNode.data.paramsList) {
        this.selectedNode.data.paramsList = this.paramsList.map((param) => ({
          paramKey: param.paramKey,
          list: [...param.list],
          showLabel: false,
          valueLabel: [],
        }));
      }
      // 返回节点保存的参数配置
      return this.selectedNode.data.paramsList.map((param) => ({
        paramKey: param.paramKey,
        list: [...param.list],
        showLabel: param.showLabel || false,
        valueLabel: param.valueLabel || [],
      }));
    },
    // 是否可以新增轮次
    canAddNewRound() {
      // 检查Luna标签是否填写
      if (
        !this.strategyForm.lunaLabel ||
        (Array.isArray(this.strategyForm.lunaLabel) &&
          this.strategyForm.lunaLabel.length === 0)
      ) {
        return false;
      }
      // 检查触达方式是否填写
      if (!this.strategyForm.method) {
        return false;
      }
      // 检查触达时间是否填写
      if (!this.strategyForm.timeType) {
        return false;
      }
      if (!this.strategyForm.startTime || !this.strategyForm.endTime) {
        return false;
      }
      // 检查时间类型限制
      if (this.strategyForm.timeType === "interval") {
        return false;
      }
      return true;
    },
    connections() {
      const connections = [];
      // 添加从开始节点到主节点的连接线
      const mainNode = this.nodes.find((n) => n.id === 13244);
      if (mainNode) {
        connections.push({
          path: this.createStartToMainConnection(),
        });
      }
      // 添加节点之间的连接线
      this.nodes.forEach((node) => {
        if (node.children && node.children.length > 0) {
          node.children.forEach((childId) => {
            const childNode = this.nodes.find((n) => n.id === childId);
            if (childNode) {
              connections.push({
                path: this.createConnectionPath(node, childNode),
              });
            }
          });
        }
      });
      return connections;
    },
  },
  mounted() {
    // this.$nextTick(() => {
    //   this.updateSvgSize();
    // });
    window.addEventListener("resize", this.updateSvgSize);
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.updateSvgSize);
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.$nextTick(() => {
          this.updateSvgSize();
        });
      }
    },
    showConfig: {
      handler(newVal) {
        this.updateSelectedNodeDetails();
      },
      deep: true,
    },
    strategyForm: {
      handler(newVal) {
        this.updateSelectedNodeDetails();
        this.$nextTick(() => {
          this.updateSvgSize();
        });
      },
      deep: true,
    },
    // 参数配置现在通过计算属性和事件处理，不需要watch监听
    // 监听选中节点变化，同步到左侧配置
    selectedNodeId(newVal) {
      this.syncNodeToLeftConfig();
    },
  },
  methods: {
    // 处理输入框空格trim - 使用公共方法
    trimInput(field) {
      trimInput(this.strategyForm, field);
    },
    // 检查输入内容是否溢出
    checkOverflow() {
      this.$nextTick(() => {
        const input = this.$refs.inputRef.$el.querySelector("input");
        if (input) {
          // 比较输入框的scrollWidth和clientWidth判断是否溢出
          this.isOverflow = input.scrollWidth > input.clientWidth;
        }
      });
    },
    getTenantList() {
      getTenantList().then((res) => {
        // console.log(res, 'getTenantList');
        this.tenantList = res.data;
      });
    },
    changeMethods() {
      // if (this)
      this.$forceUpdate();
    },
    // 处理开始时间变化
    handleStartTimeChange(value) {
      if (value && this.strategyForm.endTime) {
        this.validateTimeRange(value, this.strategyForm.endTime);
      }
    },
    // 处理结束时间变化
    handleEndTimeChange(value) {
      if (value && this.strategyForm.startTime) {
        this.validateTimeRange(this.strategyForm.startTime, value);
      }
    },
    // 处理有效时段开始时间变化
    handleInvalidStartTimeChange(value) {
      if (value && this.strategyForm.invalidEndTime) {
        this.validateInvalidTimeRange(value, this.strategyForm.invalidEndTime);
      }
    },
    // 处理有效时段结束时间变化
    handleInvalidEndTimeChange(value) {
      if (value && this.strategyForm.invalidStartTime) {
        this.validateInvalidTimeRange(
          this.strategyForm.invalidStartTime,
          value
        );
      }
    },
    // 验证时间范围
    validateTimeRange(startTime, endTime) {
      if (startTime && endTime) {
        const start = new Date(`2000-01-01 ${startTime}`);
        const end = new Date(`2000-01-01 ${endTime}`);

        if (start >= end) {
          this.$message.error("开始时间不能大于等于结束时间");
          // 可以选择清空其中一个时间或者自动调整
          // 这里选择清空结束时间
          this.strategyForm.endTime = "";
        }
      }
    },
    // 验证有效时段时间范围
    validateInvalidTimeRange(startTime, endTime) {
      if (startTime && endTime) {
        const start = new Date(`2000-01-01 ${startTime}`);
        const end = new Date(`2000-01-01 ${endTime}`);

        if (start >= end) {
          this.$message.error("有效时段结束时间不能小于等于开始时间");
          // 清空结束时间
          this.strategyForm.invalidEndTime = "";
        }
      }
    },
    open() {
      // 如果基础数据还没有加载，则加载它们
      this.getTenantList();
      const promises = [];
      this.nodes = [
        {
          id: 13244,
          x: 360,
          y: 120,
          width: 280,
          height: 160,
          round: 1,
          details: [],
          children: [],
          data: [],
        },
      ];
      if (!this.labelList || this.labelList.length === 0) {
        promises.push(this.getLunaLabel());
      }
      if (!this.paramsList || this.paramsList.length === 0) {
        promises.push(this.getParamsList());
      }
      if (!this.robotList || this.robotList.length === 0) {
        promises.push(this.getRobotList());
      }
      // 如果没有需要加载的数据，直接执行后续逻辑
      if (promises.length === 0) {
        this.executeAfterDataLoad();
        return;
      }

      Promise.all(promises).then(() => {
        this.executeAfterDataLoad();
      });
    },

    executeAfterDataLoad() {
      this.updateSelectedNodeDetails();
      if (this.type === "add") {
        this.title = "新增策略";
        // 新增策略时刷新参数列表
        this.getParamsList();
      } else if (this.type === "view") {
        this.title = "查看策略";
        this.getStrateryDetail();
      } else if (this.type === "edit") {
        this.title = "编辑策略";
        this.getStrateryDetail();
      }
    },
    getLunaLabel() {
      getLunaLabel().then((res) => {
        this.labelList = res.data;
      });
    },
    getStrateryDetail() {
      getStrateryDetail({ callStrategyId: this.id }).then((res) => {
        console.log(res, "getStrateryDetail");
        // 调用渲染策略详情的方法
        this.renderStrategyDetails(res.data);
      });
    },
    // 验证正整数输入（不允许负数和小数）
    validatePositiveNumber(field, value) {
      // 只允许数字，不允许负号和小数点
      const cleanValue = value.replace(/[^0-9]/g, "");

      if (cleanValue === "" || cleanValue === "0") {
        // 如果输入为空或0，设置为1（最小正整数）
        this.strategyForm[field] = 1;
      } else {
        // 设置为正整数
        this.strategyForm[field] = parseInt(cleanValue, 10);
      }
    },
    getRobotList() {
      let data = {
        authId: localStorage.getItem("authId"),
      };
      getRobotList(data).then((res) => {
        this.robotList = res.data;
      });
    },
    getParamsList() {
      let data = {
        type: "STRATEGY",
      };
      getParamsList(data).then((res) => {
        console.log("getParamsList API响应:", res.data);
        this.paramsList = res.data.map((item) => {
          console.log("处理参数项:", item.paramKey, "value:", item.value);
          return {
            ...item,
            list: item.value ? item.value.split(",") : [],
          };
        });
        console.log("处理后的paramsList:", this.paramsList);

        // 同步更新当前选中节点的参数配置
        if (this.selectedNode && this.selectedNode.data) {
          const existingParamsList = this.selectedNode.data.paramsList || [];
          this.selectedNode.data.paramsList = this.paramsList.map((param) => {
            const existingParam = existingParamsList.find(
              (p) => p.paramKey === param.paramKey
            );
            return {
              paramKey: param.paramKey,
              list: [...param.list],
              showLabel: existingParam ? existingParam.showLabel : false,
              valueLabel: existingParam ? existingParam.valueLabel : [],
            };
          });
        }

        // 数据加载完成后，强制更新参数配置
        this.$nextTick(() => {
          this.forceUpdateParams++;
          // 强制更新整个组件，确保界面刷新
          this.$forceUpdate();
        });
      });
    },
    setParams() {
      this.taskGroupSettingsShow = true;
    },
    handleClose() {
      this.show = false;
      // 重置策略表单数据，但保留重要的基础数据
      const originalData = this.$options.data.call(this);
      // 保留这些重要的数据，不要重置
      const preservedData = {
        paramsList: this.paramsList,
        labelList: this.labelList,
        robotList: this.robotList,
        typeList: this.typeList,
        statusList: this.statusList,
        phoneList: this.phoneList,
        methodsList: this.methodsList,
        timeList: this.timeList,
      };

      // 重置其他数据
      Object.assign(this.$data, originalData);

      // 恢复重要的数据
      Object.assign(this.$data, preservedData);
    },
    updateSvgSize() {
      if (this.$refs.mindmapContainer) {
        const container = this.$refs.mindmapContainer;
        // 计算所有节点的边界
        const bounds = this.calculateBounds();
        // 获取容器的实际可用尺寸
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;
        // 计算SVG需要的尺寸，确保包含所有节点
        const padding = 100; // 给节点周围留出空间
        const requiredWidth = Math.max(
          bounds.width + padding * 2,
          containerWidth
        );
        const requiredHeight = Math.max(
          bounds.height + padding * 2,
          containerHeight
        );
        // 设置SVG尺寸，确保内容可以滚动
        this.svgWidth = Math.max(requiredWidth, 3000); // 最小宽度
        this.svgHeight = Math.max(requiredHeight, 800); // 最小高度
        // 确保SVG不会小于容器尺寸
        this.svgWidth = Math.max(this.svgWidth, containerWidth);
        this.svgHeight = Math.max(this.svgHeight, containerHeight);
      } else {
        // 如果容器还没准备好，使用默认尺寸
        this.svgWidth = 3000;
        this.svgHeight = 800;
      }
    },
    calculateBounds() {
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;
      // 包含开始节点
      minX = Math.min(minX, this.startNodePosition.x - 20); // 开始节点中心 - 半径
      minY = Math.min(minY, this.startNodePosition.y - 20); // 开始节点中心 - 半径
      maxX = Math.max(maxX, this.startNodePosition.x + 20); // 开始节点中心 + 半径
      maxY = Math.max(maxY, this.startNodePosition.y + 20); // 开始节点中心 + 半径
      // 包含所有节点
      this.nodes.forEach((node) => {
        minX = Math.min(minX, node.x);
        minY = Math.min(minY, node.y);
        maxX = Math.max(maxX, node.x + node.width);
        maxY = Math.max(maxY, node.y + node.height + 50); // 额外空间给添加按钮
      });
      return {
        width: maxX - minX,
        height: maxY - minY,
        minX,
        minY,
      };
    },
    createStartToMainConnection() {
      // 获取开始节点的实际位置
      const startX = this.startNodePosition.x;
      const startY = this.startNodePosition.y + 20; // 开始节点下方

      // 主节点坐标（13244）
      const mainNode = this.nodes.find((n) => n.id === 13244);
      if (!mainNode) return "";
      const endX = mainNode.x + mainNode.width / 2;
      const endY = mainNode.y; // 主节点上方
      return `M ${startX} ${startY} L ${endX} ${endY}`;
    },
    createConnectionPath(parentNode, childNode) {
      // 使用父节点的实际坐标
      const startX = parentNode.x + parentNode.width / 2;
      const startY = parentNode.y + parentNode.height;
      const endX = childNode.x + childNode.width / 2;
      const endY = childNode.y;
      const midY = startY + (endY - startY) / 2;
      return `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`;
    },
    selectNode(node) {
      this.selectedNodeId = node.id;
      this.currentRound = node.round;
      // 同步节点数据到左侧配置
      this.syncNodeToLeftConfig();
      // 强制更新参数配置
      this.forceUpdateParams++;
    },
    // 重置新轮次配置（只保留策略级配置）
    resetConfigForNewRound() {
      // 重置用户群体配置 - 统一使用数组格式
      this.strategyForm.lunaLabel = [];
      // 重置触达方式配置
      this.strategyForm.phoneType = "";
      this.strategyForm.method = "";
      this.strategyForm.robotName = "";
      // 重置触达时间配置（除了时间类型，其他都重置）
      this.strategyForm.startTime = "";
      this.strategyForm.endTime = "";
      // 重置重拨设置
      this.strategyForm.interval = null;
      this.strategyForm.maxCount = null;
    },
    // 将左侧配置同步到右侧节点
    updateSelectedNodeDetails() {
      if (!this.selectedNode || this.isUpdatingNodeDetails) return;
      this.isUpdatingNodeDetails = true;
      const node = this.selectedNode;
      console.log("更新节点详情:", node.id, this.strategyForm);
      const details = [];
      // 保存所有配置数据到节点的data字段
      const nodeData = {
        // 用户群体配置
        lunaLabel: this.strategyForm.lunaLabel,
        // 触达方式配置
        phoneType: this.strategyForm.phoneType,
        method: this.strategyForm.method,
        robotName: this.strategyForm.robotName,
        // 触达时间配置
        timeType: this.strategyForm.timeType,
        startTime: this.strategyForm.startTime,
        endTime: this.strategyForm.endTime,
        // 重拨设置
        interval: this.strategyForm.interval,
        maxCount: this.strategyForm.maxCount,
        roundId: this.strategyForm.roundId,
        // 号码打散
        sameNumberNotSimultaneous: this.strategyForm.sameNumberNotSimultaneous,
        // 参数配置 - 使用当前节点的参数配置
        paramsList:
          this.selectedNode.data && this.selectedNode.data.paramsList
            ? this.selectedNode.data.paramsList.map((param) => ({
                paramKey: param.paramKey,
                list: [...param.list],
                showLabel: param.showLabel,
                valueLabel: param.valueLabel,
              }))
            : this.paramsList.map((param) => ({
                paramKey: param.paramKey,
                list: [...param.list],
                showLabel: false,
                valueLabel: [],
              })),
        // 轮次信息
        round: this.currentRound,
        // 更新时间戳
        updateTime: new Date().getTime(),
      };
      // 保存到节点的data字段
      node.data = nodeData;
      // 只显示这4个关键字段：
      // 1. luna标签 - 统一处理数组格式，优化显示
      if (this.id) {
        details.push({
          key: "id",
          value: this.strategyForm.roundId,
        });
      }
      if (
        this.strategyForm.lunaLabel &&
        this.strategyForm.lunaLabel.length > 0
      ) {
        const labelNames = this.strategyForm.lunaLabel.map((label) => {
          const labelItem = this.labelList.find((item) => item.label === label);
          return labelItem ? labelItem.name : label;
        });
        // 如果标签过多，只显示前2个，其余用省略号
        let displayValue, fullValue;
        if (labelNames.length > 2) {
          displayValue =
            labelNames.slice(0, 2).join(", ") + ` 等${labelNames.length}个`;
          fullValue = labelNames.join(", ");
        } else {
          displayValue = labelNames.join(", ");
          fullValue = displayValue;
        }
        console.log(this.strategyForm.roundId, "this.strategyForm.roundId");

        // 如果文本过长，使用更短的省略号
        if (displayValue.length > 15) {
          displayValue = displayValue.substring(0, 15) + "...";
        }
        details.push({
          key: "luna标签",
          value: displayValue,
          fullValue: fullValue,
        });
      } else {
        details.push({ key: "luna标签", value: "无" });
      }

      // 3. 触达方式
      if (this.strategyForm.method) {
        const methodItem = this.methodsList.find(
          (item) => item.value === this.strategyForm.method
        );
        details.push({
          key: "触达方式",
          value: methodItem ? methodItem.label : this.strategyForm.method,
        });
      } else {
        details.push({ key: "触达方式", value: "无" });
      }
      if (this.strategyForm.robotName) {
        const methodItem = this.robotList.find(
          (item) => item.id === this.strategyForm.robotName
        );
        details.push({
          key: "机器人名称",
          value: methodItem ? methodItem.name : this.strategyForm.method,
        });
      } else {
        details.push({ key: "机器人名称", value: "无" });
      }
      // 4. 参数配置 - 使用当前节点的参数配置，优化显示
      if (this.selectedNode.data && this.selectedNode.data.paramsList) {
        this.selectedNode.data.paramsList.forEach((param) => {
          if (param.showLabel && param.valueLabel) {
            const values = Array.isArray(param.valueLabel)
              ? param.valueLabel
              : [param.valueLabel];
            // 如果参数值过多，只显示前2个，其余用省略号
            let displayValue, fullValue;
            if (values.length > 2) {
              displayValue =
                values.slice(0, 2).join(", ") + ` 等${values.length}个`;
              fullValue = values.join(", ");
            } else {
              displayValue = values.join(", ");
              fullValue = displayValue;
            }
            details.push({
              key: param.paramKey,
              value: displayValue,
              fullValue: fullValue,
            });
          }
        });
      } else {
        // 如果没有节点参数配置，使用全局参数配置
        this.paramsList.forEach((param) => {
          if (param.showLabel && param.valueLabel) {
            const values = Array.isArray(param.valueLabel)
              ? param.valueLabel
              : [param.valueLabel];
            // 如果参数值过多，只显示前2个，其余用省略号
            let displayValue, fullValue;
            if (values.length > 2) {
              displayValue =
                values.slice(0, 2).join(", ") + ` 等${values.length}个`;
              fullValue = values.join(", ");
            } else {
              displayValue = values.join(", ");
              fullValue = displayValue;
            }
            details.push({
              key: param.paramKey,
              value: displayValue,
              fullValue: fullValue,
            });
          }
        });
      }
      // 更新节点详情
      node.details = details;
      // 动态调整节点高度
      this.updateNodeSize(node);
      // 强制更新Vue响应式数据
      this.$forceUpdate();
      // 重置更新标志
      this.$nextTick(() => {
        this.isUpdatingNodeDetails = false;
      });
    },
    // 处理参数复选框变化
    handleParamCheckboxChange(paramIndex, checked) {
      if (!this.selectedNode) return;
      // 确保节点有data字段
      if (!this.selectedNode.data) {
        this.selectedNode.data = {};
      }
      // 确保节点有paramsList字段
      if (!this.selectedNode.data.paramsList) {
        this.selectedNode.data.paramsList = this.paramsList.map((param) => ({
          paramKey: param.paramKey,
          list: [...param.list],
          showLabel: false,
          valueLabel: [],
        }));
      }
      // 更新节点的参数配置
      this.$set(
        this.selectedNode.data.paramsList[paramIndex],
        "showLabel",
        checked
      );
      // 如果取消选中，清空值
      if (!checked) {
        this.$set(
          this.selectedNode.data.paramsList[paramIndex],
          "valueLabel",
          ""
        );
      }
      // 强制更新参数配置显示
      this.forceUpdateParams++;
      // 更新节点详情
      this.updateSelectedNodeDetails();
    },
    // 处理参数下拉框变化
    handleParamSelectChange(paramIndex, value) {
      if (!this.selectedNode) return;
      // 确保节点有data字段
      if (!this.selectedNode.data) {
        this.selectedNode.data = {};
      }
      // 确保节点有paramsList字段
      if (!this.selectedNode.data.paramsList) {
        this.selectedNode.data.paramsList = this.paramsList.map((param) => ({
          paramKey: param.paramKey,
          list: [...param.list],
          showLabel: false,
          valueLabel: [],
        }));
      }
      // 更新节点的参数配置
      this.$set(
        this.selectedNode.data.paramsList[paramIndex],
        "valueLabel",
        value
      );
      // 强制更新参数配置显示
      this.forceUpdateParams++;
      // 更新节点详情
      this.updateSelectedNodeDetails();
    },
    // 处理Luna标签变化
    handleLunaLabelChange(value) {
      // 第一轮限制只能选择一个标签
      // 强制更新节点详情
      this.$nextTick(() => {
        this.updateSelectedNodeDetails();
      });
    },
    // 动态调整节点尺寸
    updateNodeSize(node) {
      const baseHeight = 40; // 轮次标题高度
      const lineHeight = 25; // 每行高度
      const padding = 20; // 内边距
      // 计算所需高度
      const contentHeight = node.details.length * lineHeight;
      const newHeight = Math.max(120, baseHeight + contentHeight + padding);
      // 更新节点高度
      node.height = newHeight;
      // 更新SVG尺寸
      this.$nextTick(() => {
        this.updateSvgSize();
      });
    },
    // 将右侧节点同步到左侧配置
    syncNodeToLeftConfig() {
      if (!this.selectedNode || this.isUpdatingNodeDetails) return;
      this.isUpdatingNodeDetails = true;
      const node = this.selectedNode;
      // 如果节点有保存的数据，从data字段恢复配置
      if (node.data) {
        const nodeData = node.data;
        // 恢复用户群体配置 - 统一使用数组格式
        if (nodeData.lunaLabel) {
          this.strategyForm.lunaLabel = Array.isArray(nodeData.lunaLabel)
            ? nodeData.lunaLabel
            : [nodeData.lunaLabel];
        } else {
          this.strategyForm.lunaLabel = [];
        }
        console.log(nodeData, "nodeData");

        // 恢复触达方式配置
        this.strategyForm.phoneType = nodeData.phoneType || "";
        this.strategyForm.method = nodeData.method || "";
        this.strategyForm.robotName = nodeData.robotName || "";
        // 恢复触达时间配置
        this.strategyForm.timeType = nodeData.timeType || "";
        this.strategyForm.startTime = nodeData.startTime || "";
        this.strategyForm.roundId = nodeData.roundId || "";
        this.strategyForm.endTime = nodeData.endTime || "";
        // 恢复重拨设置
        this.strategyForm.interval = nodeData.interval || null;
        this.strategyForm.maxCount = nodeData.maxCount || null;
        // 恢复号码打散
        this.strategyForm.sameNumberNotSimultaneous =
          nodeData.sameNumberNotSimultaneous || false;
        // 更新当前轮次
        if (nodeData.round) {
          this.currentRound = nodeData.round;
        }
      } else {
        // 如果节点没有保存的数据，重置配置
        this.strategyForm.lunaLabel = [];
        this.strategyForm.phoneType = "";
        this.strategyForm.method = "";
        this.strategyForm.robotName = "";
        this.strategyForm.startTime = "";
        this.strategyForm.endTime = "";
        this.strategyForm.interval = null;
        this.strategyForm.maxCount = null;
        this.strategyForm.sameNumberNotSimultaneous = false;
      }
      // 强制更新参数配置计算属性
      this.forceUpdateParams++;
      // 重置更新标志
      this.$nextTick(() => {
        this.isUpdatingNodeDetails = false;
      });
    },
    copyNode(node) {
      const newNode = {
        ...node,
        id: Date.now(),
        x: node.x + 20,
        y: node.y + 20,
        round: node.round, // 保持相同轮次
        children: [], // 复制节点时清空子节点
        data: node.data
          ? {
              ...node.data,
              // 深拷贝参数配置避免引用问题
              paramsList: node.data.paramsList
                ? node.data.paramsList.map((param) => ({
                    paramKey: param.paramKey,
                    list: [...param.list],
                    showLabel: param.showLabel,
                    valueLabel: param.valueLabel,
                  }))
                : [],
              // 更新轮次信息
              round: node.round,
              updateTime: new Date().getTime(),
            }
          : {
              // 如果没有数据，创建默认数据
              interval: this.strategyForm.interval || null,
              maxCount: this.strategyForm.maxCount || null,
              sameNumberNotSimultaneous:
                this.strategyForm.sameNumberNotSimultaneous || false,
              lunaLabel: [],
              phoneType: "",
              method: "",
              robotName: "",
              timeType: this.strategyForm.timeType || "",
              startTime: "",
              endTime: "",
              paramsList: this.paramsList.map((param) => ({
                paramKey: param.paramKey,
                list: [...param.list],
                showLabel: false,
                valueLabel: node.round > 1 ? [] : "",
              })),
              round: node.round,
              updateTime: new Date().getTime(),
            },
      };
      this.nodes.push(newNode);
      // 找到父节点并建立连接
      const parentNode = this.findParentNode(node);
      if (parentNode) {
        if (!parentNode.children) {
          parentNode.children = [];
        }
        parentNode.children.push(newNode.id);
      }
      // 自动选中复制的节点
      this.selectedNodeId = newNode.id;
      this.currentRound = newNode.round;
      // 同步节点数据到左侧配置
      this.syncNodeToLeftConfig();
      // 复制后更新SVG尺寸
      this.$nextTick(() => {
        this.updateSvgSize();
      });
      this.$message.success("节点复制成功");
    },
    findParentNode(node) {
      // 查找包含该节点作为子节点的父节点
      return this.nodes.find(
        (parent) => parent.children && parent.children.includes(node.id)
      );
    },
    deleteNode(node) {
      if (this.nodes.length === 1)
        return this.$message.warning("至少保留一个轮次");
      this.$confirm("确定要删除这个节点吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      }).then(() => {
        const index = this.nodes.findIndex((n) => n.id === node.id);
        if (index > -1) {
          this.nodes.splice(index, 1);
          this.$message.success("节点删除成功");
        }
      });
    },
    addChildNode(parentNode) {
      this.strategyForm.roundId = null;
      if (this.strategyForm.timeType === "interval_f")
        return this.$message.warning("间隔时间目前只支持一轮");
      // 如果按钮被禁用，不执行任何操作
      if (!this.canAddNewRound) {
        // 根据不同的校验失败原因显示不同的提示
        if (
          !this.strategyForm.lunaLabel ||
          (Array.isArray(this.strategyForm.lunaLabel) &&
            this.strategyForm.lunaLabel.length === 0)
        ) {
          this.$message.error("请先选择Luna标签");
        } else if (!this.strategyForm.method) {
          this.$message.error("请先填写触达方式");
        } else if (!this.strategyForm.timeType) {
          this.$message.error("请先填写触达时间类型");
        } else if (!this.strategyForm.startTime || !this.strategyForm.endTime) {
          this.$message.error("请先填写开始时间和结束时间");
        } else if (this.strategyForm.timeType === "interval") {
          this.$message.error("间隔时间类型只能有一轮，无法新增轮次");
        }
        return;
      }
      const newId = Date.now();
      const newNode = {
        id: newId,
        x: parentNode.x,
        y: parentNode.y + 200,
        width: 300, // 增加宽度以容纳更多内容
        height: 120, // 默认高度
        round: parentNode.round + 1, // 子节点轮次+1
        details: [], // 新增轮次时为空，不预填充任何信息
        children: [],
        data: {
          // 只保留策略级配置（间隔时间和号码打散）
          interval: this.strategyForm.interval || null,
          maxCount: this.strategyForm.maxCount || null,
          sameNumberNotSimultaneous:
            this.strategyForm.sameNumberNotSimultaneous || false,
          // 其他配置都重置为空
          lunaLabel: [],
          phoneType: "",
          method: "",
          robotName: "",
          timeType: this.strategyForm.timeType || "", // 时间类型跟随第一轮设置
          startTime: "",
          endTime: "",
          paramsList: this.paramsList.map((param) => ({
            paramKey: param.paramKey,
            list: [...param.list],
            showLabel: false,
            valueLabel: [],
          })),
          round: parentNode.round + 1,
          updateTime: new Date().getTime(),
        },
      };
      this.nodes.push(newNode);
      if (!parentNode.children) {
        parentNode.children = [];
      }
      parentNode.children.push(newId);
      // 自动选中新创建的节点
      this.selectedNodeId = newId;
      this.currentRound = newNode.round;
      // 重置左侧配置，只保留策略级配置
      this.resetConfigForNewRound();
      // 添加节点后更新SVG尺寸
      this.$nextTick(() => {
        this.updateSvgSize();
      });
      this.$message.success("子节点添加成功");
    },
    saveStrategy() {
      // 防止重复提交
      if (this.loading) {
        return;
      }
      console.log(this.strategyForm, this.nodes, "this.strategyForm");

      if (!this.strategyForm.name) {
        this.$message.error("请输入策略名称");
        return;
      }
      if (!this.strategyForm.type) {
        this.$message.error("请选择策略类型");
        return;
      }
      if (!this.strategyForm.projectName) {
        this.$message.error("请选择项目名称");
        return;
      }

      // 验证每一轮的触达方式和触达时间
      for (let i = 0; i < this.nodes.length; i++) {
        const node = this.nodes[i];
        const nodeData = node.data;

        if (!nodeData) {
          this.$message.error(`第${node.round}轮配置不完整，请检查`);
          return;
        }

        // 验证Luna标签
        if (
          !nodeData.lunaLabel ||
          (Array.isArray(nodeData.lunaLabel) && nodeData.lunaLabel.length === 0)
        ) {
          this.$message.error(`第${node.round}轮请选择Luna标签`);
          return;
        }

        // 验证触达方式
        if (!nodeData.method) {
          this.$message.error(`第${node.round}轮请选择触达方式`);
          return;
        }

        // 验证触达时间
        if (!nodeData.timeType) {
          this.$message.error(`第${node.round}轮请选择触达时间类型`);
          return;
        }

        // 验证具体时间
        if (nodeData.timeType === "interval_f") {
          // 间隔时间类型
          // if (!nodeData.startTimeList) {
          //   this.$message.error(`第${node.round}轮请选择开始时间`);
          //   return;
          // }
          if (!nodeData.startTime) {
            this.$message.error(`第${node.round}轮请填写间隔时间`);
            return;
          }
        } else {
          // 固定时间类型
          if (!nodeData.startTime) {
            this.$message.error(`第${node.round}轮请选择开始时间`);
            return;
          }
          if (!nodeData.endTime) {
            this.$message.error(`第${node.round}轮请选择结束时间`);
            return;
          }

          // 验证时间范围
          const start = new Date(`2000-01-01 ${nodeData.startTime}`);
          const end = new Date(`2000-01-01 ${nodeData.endTime}`);

          if (start >= end) {
            this.$message.error(
              `第${node.round}轮开始时间不能大于等于结束时间`
            );
            return;
          }
        }
      }

      // 检查是否有重复的轮次配置
      if (this.checkDuplicateRounds()) {
        this.$message.error("存在配置完全相同的轮次，请检查后重新配置");
        return;
      }

      // 开始提交，设置loading状态
      this.loading = true;
      let data = {
        callStrategyId: this.id,
        callStrategyName: this.strategyForm.name,
        functionType: this.strategyForm.type,
        timeType: this.strategyForm.timeType,
        callInterval: this.strategyForm.sameNumberNotSimultaneous,
        authId: this.strategyForm.projectName,
        // invalidDelayCall 第二天是否延迟呼叫
        // invalidStartTime 有效开始时间
        // invalidEndTime 有效结束时间
        invalidDelayCall:
          this.strategyForm.timeType === "interval_f"
            ? this.strategyForm.invalidDelayCall
            : undefined,
        invalidStartTime:
          this.strategyForm.timeType === "interval_f"
            ? this.strategyForm.invalidStartTime
            : undefined,
        invalidEndTime:
          this.strategyForm.timeType === "interval_f"
            ? this.strategyForm.invalidEndTime
            : undefined,
        rounds: [],
      };

      // 编辑模式下添加策略ID
      if (this.type === "edit" && this.id) {
        data.callStrategyId = this.id;
      }
      data.rounds = this.nodes.map((item, index) => {
        return {
          round: item.round,
          startTime:
            this.strategyForm.timeType === "fixed"
              ? item.data.startTime
              : item.data.startTime,
          endTime:
            this.strategyForm.timeType === "fixed"
              ? item.data.endTime
              : undefined,
          label: item.data.lunaLabel.join(","),
          robotId: item.data.robotName,
          roundId: item.data.roundId,
          replayInterval: item.data.interval,
          maxReplayNumber: item.data.maxCount,
          ivr: item.data.method === "IVR",
          callRule: item.data.phoneType,
          callInterval: item.data.sameNumberNotSimultaneous,
          collectionParamCheck: item.data.paramsList
            .filter(
              (value) =>
                value.valueLabel &&
                (Array.isArray(value.valueLabel)
                  ? value.valueLabel.length > 0
                  : value.valueLabel)
            )
            .map((value) => {
              return {
                name: value.paramKey,
                value: Array.isArray(value.valueLabel)
                  ? value.valueLabel.join(",")
                  : value.valueLabel,
              };
            }),
          intervalTime: item.data.interval,
        };
      });

      // 根据类型选择新增或编辑接口
      const apiCall =
        this.type === "edit" ? editStratery(data) : addStratery(data);

      apiCall
        .then((res) => {
          if (res.code == 200) {
            this.$message.success(
              this.type === "edit" ? "策略更新成功" : "策略保存成功"
            );
            this.$emit("getList");
            this.handleClose("confirm");
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },

    // 检查是否有重复的轮次配置
    checkDuplicateRounds() {
      if (this.nodes.length <= 1) {
        return false; // 只有一个轮次，不存在重复
      }

      // 提取所有轮次的关键配置信息进行比较
      const roundConfigs = this.nodes
        .map((node) => {
          if (!node.data) return null;

          const config = {
            // luna标签
            lunaLabel: Array.isArray(node.data.lunaLabel)
              ? node.data.lunaLabel.sort().join(",")
              : node.data.lunaLabel || "",
            // 触达电话
            phoneType: node.data.phoneType || "",

            // 触达方式
            method: node.data.method || "",

            // 机器人名称
            robotName: node.data.robotName || "",

            // 开始时间
            startTime: node.data.startTime || "",

            // 结束时间
            endTime: node.data.endTime || "",

            // 重拨间隔
            interval: node.data.interval || "",

            // 最大重拨数
            maxCount: node.data.maxCount || "",

            // 参数设置 - 将参数配置转换为字符串进行比较
            paramsConfig: this.getParamsConfigString(
              node.data.paramsList || []
            ),
          };

          return config;
        })
        .filter((config) => config !== null);

      // 检查是否有重复的配置
      for (let i = 0; i < roundConfigs.length; i++) {
        for (let j = i + 1; j < roundConfigs.length; j++) {
          if (this.isConfigEqual(roundConfigs[i], roundConfigs[j])) {
            console.log("发现重复轮次配置:", roundConfigs[i]);
            return true;
          }
        }
      }

      return false;
    },

    // 比较两个配置是否相同
    isConfigEqual(config1, config2) {
      return (
        config1.lunaLabel === config2.lunaLabel &&
        config1.phoneType === config2.phoneType &&
        config1.method === config2.method &&
        config1.robotName === config2.robotName &&
        config1.startTime === config2.startTime &&
        config1.endTime === config2.endTime &&
        config1.interval === config2.interval &&
        config1.maxCount === config2.maxCount &&
        config1.paramsConfig === config2.paramsConfig
      );
    },

    // 将参数配置转换为字符串用于比较
    getParamsConfigString(paramsList) {
      if (!paramsList || paramsList.length === 0) {
        return "";
      }

      // 只比较已启用的参数配置
      const enabledParams = paramsList
        .filter(
          (param) =>
            param.showLabel &&
            param.valueLabel &&
            (Array.isArray(param.valueLabel)
              ? param.valueLabel.length > 0
              : param.valueLabel)
        )
        .map((param) => {
          const values = Array.isArray(param.valueLabel)
            ? param.valueLabel.sort().join(",")
            : param.valueLabel;
          return `${param.paramKey}:${values}`;
        })
        .sort()
        .join("|");

      return enabledParams;
    },

    // 根据策略详情数据渲染页面
    renderStrategyDetails(strategyData) {
      console.log("渲染策略详情数据:", strategyData);
      // 设置策略基本信息
      this.strategyForm = {
        name: strategyData.callStrategyName || "",
        type: strategyData.functionType || "", // 策略类型
        lunaLabel: "ALL",
        repaymentStatus: "",
        paramsList: [],
        phoneType: "",
        roundId: strategyData.rounds[0].id,
        projectName: strategyData.authId || "",
        startTimeList: "null",
        method: "",
        robotName: "",
        timeType: strategyData.timeType || "", // 时间类型
        startTime: strategyData.startTime || "",
        endTime: strategyData.endTime || "",
        interval: strategyData.replayInterval || "", // 重拨间隔
        maxCount: strategyData.maxReplayNumber || "", // 最大重拨次数
        sameNumberNotSimultaneous: strategyData.callInterval,
        invalidDelayCall: strategyData.invalidDelayCall,
        invalidStartTime: strategyData.invalidStartTime,
        invalidEndTime: strategyData.invalidEndTime,
      };
      // 清空现有节点
      this.nodes = [];
      this.checkOverflow();
      // 根据轮次数据创建节点
      if (strategyData.rounds && strategyData.rounds.length > 0) {
        strategyData.rounds.forEach((roundData, index) => {
          const nodeId = 13244 + index; // 生成唯一ID

          // 创建节点数据
          const node = {
            id: nodeId,
            round: roundData.round,
            x: 350, // 所有节点水平居中
            y: 140 + index * 200, // 垂直排列，每个节点间隔200px
            width: 300,
            height: 200,
            children: [],
            data: {
              // 用户群体配置 - 统一使用数组格式
              lunaLabel: roundData.label
                ? roundData.label.includes(",")
                  ? roundData.label.split(",")
                  : [roundData.label]
                : [],
              roundId: roundData.roundId,
              // 触达方式配置
              phoneType: roundData.callRule || "",
              method: roundData.ivr ? "IVR" : "机器人",
              robotName: roundData.robotId || "",

              // 触达时间配置
              timeType: strategyData.timeType, // 需要根据实际情况设置
              startTime: roundData.startTime || "",
              endTime: roundData.endTime || "",

              // 重拨配置
              interval: roundData.replayInterval || "",
              maxCount: roundData.maxReplayNumber, // 需要根据实际情况设置
              roundId: roundData.id,
              // 号码打散配置
              sameNumberNotSimultaneous: strategyData.callInterval || false,

              // 参数配置 - 确保包含所有参数，不仅仅是collectionParamCheck中的
              paramsList: this.paramsList.map((globalParam) => {
                // 检查这个参数是否在collectionParamCheck中
                const existingParam = roundData.collectionParamCheck
                  ? roundData.collectionParamCheck.find(
                      (p) => p.name === globalParam.paramKey
                    )
                  : null;

                console.log(
                  "渲染参数配置:",
                  globalParam.paramKey,
                  "existingParam:",
                  existingParam
                );

                return {
                  paramKey: globalParam.paramKey,
                  list: [...globalParam.list], // 使用全局参数列表，包含所有可选选项
                  showLabel: !!existingParam, // 如果存在则显示
                  valueLabel: existingParam
                    ? existingParam.value.includes(",")
                      ? existingParam.value.split(",")
                      : [existingParam.value]
                    : [],
                };
              }),

              // 轮次信息
              round: roundData.round,
            },
            details: this.generateNodeDetails({
              label: roundData.label,
              repaymentStatus: roundData.repaymentStatus,
              ivr: roundData.ivr,
              callRule: roundData.callRule,
              roundId: roundData.roundId,
              startTime: roundData.startTime,
              endTime: roundData.endTime,
              roundId: roundData.id,
              intervalTime: roundData.intervalTime,
              callInterval: roundData.callInterval,
              collectionParamCheck: roundData.collectionParamCheck,
            }),
          };

          this.nodes.push(node);

          // 建立父子关系（除了第一个节点，其他都是前一个节点的子节点）
          if (index > 0) {
            const parentNode = this.nodes[index - 1];
            if (!parentNode.children) {
              parentNode.children = [];
            }
            parentNode.children.push(nodeId);
          }
        });

        // 选中第一个节点并同步到左侧配置
        if (this.nodes.length > 0) {
          this.selectedNodeId = this.nodes[0].id;
          this.currentRound = this.nodes[0].round;
          // 直接设置第一轮的数据到左侧配置
          const firstRoundData = this.nodes[0].data;
          this.strategyForm.lunaLabel = Array.isArray(firstRoundData.lunaLabel)
            ? firstRoundData.lunaLabel
            : [firstRoundData.lunaLabel || ""];
          this.strategyForm.phoneType = firstRoundData.phoneType || "";
          this.strategyForm.method = firstRoundData.method || "";
          this.strategyForm.robotName = firstRoundData.robotName || "";
          this.strategyForm.startTime = firstRoundData.startTime || "";
          this.strategyForm.endTime = firstRoundData.endTime || "";
          this.strategyForm.interval = firstRoundData.interval || null;
          this.strategyForm.maxCount = firstRoundData.maxCount || null;
          this.strategyForm.sameNumberNotSimultaneous =
            firstRoundData.sameNumberNotSimultaneous || false;
          // 强制更新参数配置计算属性
          this.forceUpdateParams++;

          // 强制更新Vue响应式数据
          this.$forceUpdate();
        }
      }

      // 更新SVG尺寸
      this.$nextTick(() => {
        this.updateSvgSize();
      });
    },

    // 生成节点详情显示文本（只显示关键的4个字段）
    generateNodeDetails(roundData) {
      const details = [];
      details.push({
        key: "id",
        value: roundData.roundId,
      });
      // 1. luna标签 - 优化显示
      if (roundData.label) {
        const labelNames = roundData.label.split(",").map((label) => {
          const labelItem = this.labelList.find((item) => item.label === label);
          return labelItem ? labelItem.name : label;
        });
        // 如果标签过多，只显示前2个，其余用省略号
        let displayValue, fullValue;
        if (labelNames.length > 2) {
          displayValue =
            labelNames.slice(0, 2).join(", ") + ` 等${labelNames.length}个`;
          fullValue = labelNames.join(", ");
        } else {
          displayValue = labelNames.join(", ");
          fullValue = displayValue;
        }

        // 如果文本过长，使用更短的省略号
        if (displayValue.length > 15) {
          displayValue = displayValue.substring(0, 15) + "...";
        }

        details.push({
          key: "luna标签",
          value: displayValue,
          fullValue: fullValue,
        });
      } else {
        details.push({ key: "luna标签", value: "无" });
      }
      // 3. 触达方式
      details.push({
        key: "触达方式",
        value: roundData.ivr ? "IVR" : "机器人",
      });
      if (this.strategyForm.robotName) {
        const methodItem = this.robotName.find(
          (item) => item.id === this.strategyForm.robotName
        );
        details.push({
          key: "机器人名称",
          value: methodItem ? methodItem.name : this.strategyForm.method,
        });
      } else {
        details.push({ key: "机器人名称", value: "无" });
      }
      // // 4. 最大重拨数（策略级别设置）
      // if (this.strategyForm.maxCount) {
      //   details.push({
      //     key: "最大重拨数",
      //     value: this.strategyForm.maxCount + "次"
      //   });
      // }

      // 5. 参数配置（显示全部参数）
      if (
        roundData.collectionParamCheck &&
        roundData.collectionParamCheck.length > 0
      ) {
        roundData.collectionParamCheck.forEach((param) => {
          details.push({
            key: param.name,
            value: param.value,
          });
        });
      }

      return details;
    },

    // 拖拽相关方法
    startDragStartNode(event) {
      this.isDragging = true;
      this.dragNode = {
        id: "start",
        x: this.startNodePosition.x,
        y: this.startNodePosition.y,
        width: 40, // 圆形直径
        height: 40,
      };

      // 获取容器位置，计算正确的偏移量
      const containerRect = this.$refs.mindmapContainer.getBoundingClientRect();
      this.dragOffset = {
        x: event.clientX - containerRect.left - this.startNodePosition.x,
        y: event.clientY - containerRect.top - this.startNodePosition.y,
      };

      document.addEventListener("mousemove", this.onDragStartNode);
      document.addEventListener("mouseup", this.stopDragStartNode);
      event.preventDefault();
    },
    onDragStartNode(event) {
      if (!this.isDragging || !this.dragNode) return;

      // 计算新的位置
      let newX = event.clientX - this.dragOffset.x;
      let newY = event.clientY - this.dragOffset.y;

      // 获取SVG容器的边界
      const svgContainer = this.$refs.mindmapSvg;
      if (svgContainer) {
        const containerRect =
          this.$refs.mindmapContainer.getBoundingClientRect();

        // 计算相对于SVG的坐标
        const relativeX = newX - containerRect.left;
        const relativeY = newY - containerRect.top;

        // 设置边界限制
        const minX = 20; // 圆形半径
        const minY = 20; // 圆形半径
        const maxX = Math.max(this.svgWidth - 20, 20);
        const maxY = Math.max(this.svgHeight - 20, 20);

        // 限制节点在边界内
        newX = Math.max(minX, Math.min(maxX, relativeX));
        newY = Math.max(minY, Math.min(maxY, relativeY));
      }

      // 更新开始节点的位置
      this.dragNode.x = newX;
      this.dragNode.y = newY;
      this.startNodePosition.x = newX;
      this.startNodePosition.y = newY;

      // 更新SVG中的开始节点位置
      const startNode =
        this.$refs.mindmapSvg.querySelector(".start-node circle");
      const startText = this.$refs.mindmapSvg.querySelector(".start-node text");
      if (startNode) {
        startNode.setAttribute("cx", newX);
        startNode.setAttribute("cy", newY);
      }
      if (startText) {
        startText.setAttribute("x", newX);
        startText.setAttribute("y", newY + 5);
      }
    },
    stopDragStartNode() {
      this.isDragging = false;
      this.dragNode = null;
      this.dragOffset = { x: 0, y: 0 };
      // 拖拽结束后更新SVG尺寸
      this.$nextTick(() => {
        this.updateSvgSize();
      });
      document.removeEventListener("mousemove", this.onDragStartNode);
      document.removeEventListener("mouseup", this.stopDragStartNode);
    },
    startDrag(event, node) {
      this.isDragging = true;
      this.dragNode = node;

      // 获取容器位置，计算正确的偏移量
      const containerRect = this.$refs.mindmapContainer.getBoundingClientRect();
      this.dragOffset = {
        x: event.clientX - containerRect.left - node.x,
        y: event.clientY - containerRect.top - node.y,
      };

      document.addEventListener("mousemove", this.onDrag);
      document.addEventListener("mouseup", this.stopDrag);
      event.preventDefault();
    },
    onDrag(event) {
      if (!this.isDragging || !this.dragNode) return;

      // 计算新的位置
      let newX = event.clientX - this.dragOffset.x;
      let newY = event.clientY - this.dragOffset.y;

      // 获取SVG容器的边界
      const svgContainer = this.$refs.mindmapSvg;
      if (svgContainer) {
        const svgRect = svgContainer.getBoundingClientRect();
        const containerRect =
          this.$refs.mindmapContainer.getBoundingClientRect();

        // 计算相对于SVG的坐标
        const relativeX = newX - containerRect.left;
        const relativeY = newY - containerRect.top;

        // 设置边界限制
        const minX = 0;
        const minY = 0;
        const maxX = Math.max(this.svgWidth - this.dragNode.width, 0);
        const maxY = Math.max(this.svgHeight - this.dragNode.height, 0);

        // 限制节点在边界内
        newX = Math.max(minX, Math.min(maxX, relativeX));
        newY = Math.max(minY, Math.min(maxY, relativeY));
      }

      this.dragNode.x = newX;
      this.dragNode.y = newY;

      // 实时更新与该节点相关的连接线
      this.updateConnectionsForNode(this.dragNode);
    },
    stopDrag() {
      this.isDragging = false;
      this.dragNode = null;
      this.dragOffset = { x: 0, y: 0 };
      // 拖拽结束后更新SVG尺寸和连接线
      this.$nextTick(() => {
        this.updateSvgSize();
        this.updateAllCustomConnections();
      });
      document.removeEventListener("mousemove", this.onDrag);
      document.removeEventListener("mouseup", this.stopDrag);
    },

    // 获取截断后的文本
    getTruncatedText(detail, nodeWidth) {
      const fullText = `${detail.key}: ${detail.value}`;

      // 根据节点宽度设置最大字符数（进一步增加字符数限制）
      let maxChars;
      if (nodeWidth <= 280) {
        maxChars = 35; // 280px宽度增加到35个字符
      } else if (nodeWidth <= 300) {
        maxChars = 40; // 300px宽度增加到40个字符
      } else {
        maxChars = 45; // 更大宽度显示更多字符
      }

      // 如果文本长度小于最大字符数，直接返回
      if (fullText.length <= maxChars) {
        return fullText;
      }

      // 需要截断，但保留更多内容
      const result = fullText.substring(0, maxChars - 3) + "...";

      return result;
    },

    // 显示tooltip
    showTooltip(event, detail, node) {
      const fullText = `${detail.key}: ${detail.fullValue || detail.value}`;
      const displayedText = this.getTruncatedText(detail, node.width);

      // 如果文本没有被截断，不需要显示tooltip
      if (fullText === displayedText) {
        return;
      }

      this.showTooltipFlag = true;

      // 计算tooltip位置和尺寸
      const svgRect = this.$refs.mindmapSvg.getBoundingClientRect();
      const mouseX = event.clientX - svgRect.left;
      const mouseY = event.clientY - svgRect.top;

      // 计算tooltip内容宽度
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      context.font = "12px Arial, sans-serif";

      const textWidth = context.measureText(fullText).width;
      canvas.remove();

      // 设置tooltip尺寸
      const tooltipWidth = Math.max(200, textWidth + 20);
      const tooltipHeight = 30;

      // 计算tooltip位置（优先显示在鼠标上方，避免遮挡节点）
      let tooltipX = mouseX - tooltipWidth / 2; // 居中显示
      let tooltipY = mouseY - tooltipHeight - 20; // 显示在鼠标上方，距离更远

      // 如果tooltip会超出左边界，调整位置
      if (tooltipX < 10) {
        tooltipX = 10;
      }

      // 如果tooltip会超出右边界，调整位置
      if (tooltipX + tooltipWidth > svgRect.width - 10) {
        tooltipX = svgRect.width - tooltipWidth - 10;
      }

      // 如果tooltip会超出上边界，则显示在鼠标下方
      if (tooltipY < 10) {
        tooltipY = mouseY + 20;
      }

      this.tooltip = {
        x: tooltipX,
        y: tooltipY,
        width: tooltipWidth,
        height: tooltipHeight,
        content: fullText,
      };
    },

    // 隐藏tooltip
    hideTooltip() {
      this.showTooltipFlag = false;
      this.tooltip = {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        content: "",
      };
    },

    // 连接相关方法
    startConnection(node) {
      if (this.isConnecting) {
        // 如果已经在连接状态，取消连接
        this.cancelConnection();
        return;
      }

      this.isConnecting = true;
      this.connectionStart = node;
      this.$message.info("点击目标节点完成连接，或点击空白区域取消");

      // 添加点击空白区域监听
      this.$nextTick(() => {
        document.addEventListener("click", this.handleBlankClick);
      });
    },

    onNodeHover(node) {
      if (
        this.isConnecting &&
        this.connectionStart &&
        this.connectionStart.id !== node.id
      ) {
        // 更新连接预览线
        this.updateConnectionPreview(this.connectionStart, node);
      }
    },

    onNodeLeave(node) {
      if (this.isConnecting) {
        this.connectionPreview = null;
      }
    },

    updateConnectionPreview(startNode, endNode) {
      const startX = startNode.x + startNode.width / 2;
      const startY = startNode.y + startNode.height / 2;

      // 计算目标节点的连接点，使用更精确的算法
      const arrowOffset = 8; // 减少箭头偏移量，让箭头更贴近节点
      let endX, endY;

      // 计算两个节点中心的距离和角度
      const dx = endNode.x + endNode.width / 2 - startX;
      const dy = endNode.y + endNode.height / 2 - startY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance === 0) return; // 避免除零错误

      // 计算从起点到终点的单位向量
      const unitX = dx / distance;
      const unitY = dy / distance;

      // 计算箭头应该指向的节点边界点
      // 使用射线与矩形相交的算法找到最佳连接点
      const intersections = this.getNodeIntersections(startNode, endNode);

      if (intersections.length > 0) {
        // 选择距离起点最近的交点
        const closestIntersection = intersections.reduce((closest, current) => {
          const distToStart = Math.sqrt(
            Math.pow(current.x - startX, 2) + Math.pow(current.y - startY, 2)
          );
          const closestDist = Math.sqrt(
            Math.pow(closest.x - startX, 2) + Math.pow(closest.y - startY, 2)
          );
          return distToStart < closestDist ? current : closest;
        });

        endX = closestIntersection.x;
        endY = closestIntersection.y;
      } else {
        // 备用方案：使用简化的方向判断
        if (Math.abs(dx) > Math.abs(dy)) {
          // 水平方向连接
          if (dx > 0) {
            endX = endNode.x - arrowOffset;
            endY = endNode.y + endNode.height / 2;
          } else {
            endX = endNode.x + endNode.width + arrowOffset;
            endY = endNode.y + endNode.height / 2;
          }
        } else {
          // 垂直方向连接
          if (dy > 0) {
            endX = endNode.x + endNode.width / 2;
            endY = endNode.y - arrowOffset;
          } else {
            endX = endNode.x + endNode.width / 2;
            endY = endNode.y + endNode.height + arrowOffset;
          }
        }
      }

      // 创建更平滑的贝塞尔曲线连接，避免遮挡卡片
      const finalDx = endX - startX;
      const finalDy = endY - startY;
      const finalDistance = Math.sqrt(finalDx * finalDx + finalDy * finalDy);

      // 根据距离和节点位置调整控制点，确保线条不穿过卡片
      const controlOffset = Math.min(finalDistance * 0.4, 120);

      let cp1X, cp1Y, cp2X, cp2Y;

      // 检查是否需要绕过节点
      const needsDetour = this.checkIfLineIntersectsNodes(
        startX,
        startY,
        endX,
        endY
      );

      if (needsDetour) {
        // 需要绕行的情况，使用更大的控制点偏移
        const detourOffset = Math.max(controlOffset * 1.5, 80);

        if (Math.abs(finalDx) > Math.abs(finalDy)) {
          // 水平方向绕行
          cp1X = startX + (finalDx > 0 ? detourOffset : -detourOffset);
          cp1Y =
            startY + (finalDy > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
          cp2X = endX + (finalDx > 0 ? -detourOffset : detourOffset);
          cp2Y =
            endY + (finalDy > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
        } else {
          // 垂直方向绕行
          cp1X =
            startX + (finalDx > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
          cp1Y = startY + (finalDy > 0 ? detourOffset : -detourOffset);
          cp2X =
            endX + (finalDx > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
          cp2Y = endY + (finalDy > 0 ? -detourOffset : detourOffset);
        }
      } else {
        // 正常连接
        if (Math.abs(finalDx) > Math.abs(finalDy)) {
          // 水平方向连接
          cp1X = startX + (finalDx > 0 ? controlOffset : -controlOffset);
          cp1Y = startY;
          cp2X = endX + (finalDx > 0 ? -controlOffset : controlOffset);
          cp2Y = endY;
        } else {
          // 垂直方向连接
          cp1X = startX;
          cp1Y = startY + (finalDy > 0 ? controlOffset : -controlOffset);
          cp2X = endX;
          cp2Y = endY + (finalDy > 0 ? -controlOffset : controlOffset);
        }
      }

      this.connectionPreview = `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`;
    },

    // 计算射线与矩形节点的交点
    getNodeIntersections(startNode, endNode) {
      const intersections = [];
      const startX = startNode.x + startNode.width / 2;
      const startY = startNode.y + startNode.height / 2;

      // 计算射线方向
      const dx = endNode.x + endNode.width / 2 - startX;
      const dy = endNode.y + endNode.height / 2 - startY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance === 0) return intersections;

      const unitX = dx / distance;
      const unitY = dy / distance;

      // 检查与目标节点四条边的交点
      const edges = [
        {
          x1: endNode.x,
          y1: endNode.y,
          x2: endNode.x + endNode.width,
          y2: endNode.y,
        }, // 上边
        {
          x1: endNode.x + endNode.width,
          y1: endNode.y,
          x2: endNode.x + endNode.width,
          y2: endNode.y + endNode.height,
        }, // 右边
        {
          x1: endNode.x,
          y1: endNode.y + endNode.height,
          x2: endNode.x + endNode.width,
          y2: endNode.y + endNode.height,
        }, // 下边
        {
          x1: endNode.x,
          y1: endNode.y,
          x2: endNode.x,
          y2: endNode.y + endNode.height,
        }, // 左边
      ];

      edges.forEach((edge) => {
        const intersection = this.getLineIntersection(
          startX,
          startY,
          startX + unitX * 1000,
          startY + unitY * 1000, // 射线
          edge.x1,
          edge.y1,
          edge.x2,
          edge.y2 // 矩形边
        );

        if (intersection) {
          // 检查交点是否在边的范围内
          const isOnEdge = this.isPointOnLineSegment(intersection, edge);
          if (isOnEdge) {
            intersections.push(intersection);
          }
        }
      });

      return intersections;
    },

    // 计算两条线的交点
    getLineIntersection(x1, y1, x2, y2, x3, y3, x4, y4) {
      const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      if (Math.abs(denom) < 1e-10) return null; // 平行线

      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
      const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
        return {
          x: x1 + t * (x2 - x1),
          y: y1 + t * (y2 - y1),
        };
      }

      return null;
    },

    // 检查点是否在线段上
    isPointOnLineSegment(point, line) {
      const { x, y } = point;
      const { x1, y1, x2, y2 } = line;

      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);

      return (
        x >= minX - 1e-6 &&
        x <= maxX + 1e-6 &&
        y >= minY - 1e-6 &&
        y <= maxY + 1e-6
      );
    },

    // 检查连接线是否会与节点相交
    checkIfLineIntersectsNodes(startX, startY, endX, endY) {
      // 检查连接线是否与任何节点相交
      for (const node of this.nodes) {
        if (this.lineIntersectsRect(startX, startY, endX, endY, node)) {
          return true;
        }
      }
      return false;
    },

    // 检查线段是否与矩形相交
    lineIntersectsRect(x1, y1, x2, y2, rect) {
      // 检查线段是否与矩形的任何边相交
      const rectEdges = [
        { x1: rect.x, y1: rect.y, x2: rect.x + rect.width, y2: rect.y }, // 上边
        {
          x1: rect.x + rect.width,
          y1: rect.y,
          x2: rect.x + rect.width,
          y2: rect.y + rect.height,
        }, // 右边
        {
          x1: rect.x,
          y1: rect.y + rect.height,
          x2: rect.x + rect.width,
          y2: rect.y + rect.height,
        }, // 下边
        { x1: rect.x, y1: rect.y, x2: rect.x, y2: rect.y + rect.height }, // 左边
      ];

      for (const edge of rectEdges) {
        if (
          this.getLineIntersection(
            x1,
            y1,
            x2,
            y2,
            edge.x1,
            edge.y1,
            edge.x2,
            edge.y2
          )
        ) {
          return true;
        }
      }
      return false;
    },

    selectNode(node) {
      if (
        this.isConnecting &&
        this.connectionStart &&
        this.connectionStart.id !== node.id
      ) {
        // 完成连接
        this.createCustomConnection(this.connectionStart, node);
        this.cancelConnection();
        return;
      }

      this.selectedNodeId = node.id;
      this.currentRound = node.round;
      // 同步节点数据到左侧配置
      this.syncNodeToLeftConfig();
      // 强制更新参数配置
      this.forceUpdateParams++;
    },

    createCustomConnection(startNode, endNode) {
      // 检查是否已存在连接
      const existingConnection = this.customConnections.find(
        (conn) => conn.from === startNode.id && conn.to === endNode.id
      );

      if (existingConnection) {
        this.$message.warning("连接已存在");
        return;
      }

      // 计算连接点，使用优化的箭头指向算法
      const startX = startNode.x + startNode.width / 2;
      const startY = startNode.y + startNode.height / 2;

      // 使用与预览线相同的精确算法
      const arrowOffset = 8; // 减少箭头偏移量，让箭头更贴近节点
      let endX, endY;

      // 计算两个节点中心的距离和角度
      const dx = endNode.x + endNode.width / 2 - startX;
      const dy = endNode.y + endNode.height / 2 - startY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance === 0) return; // 避免除零错误

      // 计算箭头应该指向的节点边界点
      const intersections = this.getNodeIntersections(startNode, endNode);

      if (intersections.length > 0) {
        // 选择距离起点最近的交点
        const closestIntersection = intersections.reduce((closest, current) => {
          const distToStart = Math.sqrt(
            Math.pow(current.x - startX, 2) + Math.pow(current.y - startY, 2)
          );
          const closestDist = Math.sqrt(
            Math.pow(closest.x - startX, 2) + Math.pow(closest.y - startY, 2)
          );
          return distToStart < closestDist ? current : closest;
        });

        endX = closestIntersection.x;
        endY = closestIntersection.y;
      } else {
        // 备用方案：使用简化的方向判断
        if (Math.abs(dx) > Math.abs(dy)) {
          // 水平方向连接
          if (dx > 0) {
            endX = endNode.x - arrowOffset;
            endY = endNode.y + endNode.height / 2;
          } else {
            endX = endNode.x + endNode.width + arrowOffset;
            endY = endNode.y + endNode.height / 2;
          }
        } else {
          // 垂直方向连接
          if (dy > 0) {
            endX = endNode.x + endNode.width / 2;
            endY = endNode.y - arrowOffset;
          } else {
            endX = endNode.x + endNode.width / 2;
            endY = endNode.y + endNode.height + arrowOffset;
          }
        }
      }

      // 创建更平滑的贝塞尔曲线连接，避免遮挡卡片
      const finalDx = endX - startX;
      const finalDy = endY - startY;
      const finalDistance = Math.sqrt(finalDx * finalDx + finalDy * finalDy);

      // 根据距离和节点位置调整控制点，确保线条不穿过卡片
      const controlOffset = Math.min(finalDistance * 0.4, 120);

      let cp1X, cp1Y, cp2X, cp2Y;

      // 检查是否需要绕过节点
      const needsDetour = this.checkIfLineIntersectsNodes(
        startX,
        startY,
        endX,
        endY
      );

      if (needsDetour) {
        // 需要绕行的情况，使用更大的控制点偏移
        const detourOffset = Math.max(controlOffset * 1.5, 80);

        if (Math.abs(finalDx) > Math.abs(finalDy)) {
          // 水平方向绕行
          cp1X = startX + (finalDx > 0 ? detourOffset : -detourOffset);
          cp1Y =
            startY + (finalDy > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
          cp2X = endX + (finalDx > 0 ? -detourOffset : detourOffset);
          cp2Y =
            endY + (finalDy > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
        } else {
          // 垂直方向绕行
          cp1X =
            startX + (finalDx > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
          cp1Y = startY + (finalDy > 0 ? detourOffset : -detourOffset);
          cp2X =
            endX + (finalDx > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
          cp2Y = endY + (finalDy > 0 ? -detourOffset : detourOffset);
        }
      } else {
        // 正常连接
        if (Math.abs(finalDx) > Math.abs(finalDy)) {
          // 水平方向连接
          cp1X = startX + (finalDx > 0 ? controlOffset : -controlOffset);
          cp1Y = startY;
          cp2X = endX + (finalDx > 0 ? -controlOffset : controlOffset);
          cp2Y = endY;
        } else {
          // 垂直方向连接
          cp1X = startX;
          cp1Y = startY + (finalDy > 0 ? controlOffset : -controlOffset);
          cp2X = endX;
          cp2Y = endY + (finalDy > 0 ? -controlOffset : controlOffset);
        }
      }

      const path = `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`;

      this.customConnections.push({
        from: startNode.id,
        to: endNode.id,
        fromNode: startNode,
        toNode: endNode,
        path: path,
      });

      // 更新目标节点的连接信息
      this.updateNodeConnectionInfo(endNode);

      this.$message.success(`已连接 ${startNode.id} → ${endNode.id}`);
    },

    updateNodeConnectionInfo(node) {
      // 查找连接到该节点的所有连接
      const incomingConnections = this.customConnections.filter(
        (conn) => conn.to === node.id
      );

      if (incomingConnections.length > 0) {
        // 在节点详情中添加连接信息
        const connectionInfo = incomingConnections
          .map((conn) => `来自${conn.from}`)
          .join(", ");

        // 确保节点有details数组
        if (!node.details) {
          node.details = [];
        }

        // 移除旧的连接信息
        node.details = node.details.filter(
          (detail) => detail.key !== "连接来源"
        );

        // 添加新的连接信息
        // node.details.push({
        //   key: '连接来源',
        //   value: connectionInfo,
        //   fullValue: connectionInfo
        // });

        // 更新节点尺寸
        this.updateNodeSize(node);
      }
    },

    deleteCustomConnection(index) {
      const connection = this.customConnections[index];
      if (connection) {
        // 更新目标节点的连接信息
        this.updateNodeConnectionInfo(connection.toNode);
        this.customConnections.splice(index, 1);
        this.$message.success("连接已删除");
      }
    },

    cancelConnection() {
      this.isConnecting = false;
      this.connectionStart = null;
      this.connectionPreview = null;
      document.removeEventListener("click", this.handleBlankClick);
    },

    handleBlankClick(event) {
      if (this.isConnecting) {
        // 检查点击的是否是SVG空白区域
        const target = event.target;
        if (
          target.tagName === "svg" ||
          target.classList.contains("mindmap-svg")
        ) {
          this.cancelConnection();
          this.$message.info("已取消连接");
        }
      }
    },

    // 更新所有自定义连接线
    updateAllCustomConnections() {
      this.customConnections.forEach((connection, index) => {
        // 重新计算连接线路径
        const startX = connection.fromNode.x + connection.fromNode.width / 2;
        const startY = connection.fromNode.y + connection.fromNode.height / 2;

        // 使用优化的箭头指向算法
        const arrowOffset = 8; // 减少箭头偏移量，让箭头更贴近节点
        let endX, endY;

        // 计算两个节点中心的距离和角度
        const dx = connection.toNode.x + connection.toNode.width / 2 - startX;
        const dy = connection.toNode.y + connection.toNode.height / 2 - startY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance === 0) return; // 避免除零错误

        // 计算箭头应该指向的节点边界点
        const intersections = this.getNodeIntersections(
          connection.fromNode,
          connection.toNode
        );

        if (intersections.length > 0) {
          // 选择距离起点最近的交点
          const closestIntersection = intersections.reduce(
            (closest, current) => {
              const distToStart = Math.sqrt(
                Math.pow(current.x - startX, 2) +
                  Math.pow(current.y - startY, 2)
              );
              const closestDist = Math.sqrt(
                Math.pow(closest.x - startX, 2) +
                  Math.pow(closest.y - startY, 2)
              );
              return distToStart < closestDist ? current : closest;
            }
          );

          endX = closestIntersection.x;
          endY = closestIntersection.y;
        } else {
          // 备用方案：使用简化的方向判断
          if (Math.abs(dx) > Math.abs(dy)) {
            // 水平方向连接
            if (dx > 0) {
              endX = connection.toNode.x - arrowOffset;
              endY = connection.toNode.y + connection.toNode.height / 2;
            } else {
              endX =
                connection.toNode.x + connection.toNode.width + arrowOffset;
              endY = connection.toNode.y + connection.toNode.height / 2;
            }
          } else {
            // 垂直方向连接
            if (dy > 0) {
              endX = connection.toNode.x + connection.toNode.width / 2;
              endY = connection.toNode.y - arrowOffset;
            } else {
              endX = connection.toNode.x + connection.toNode.width / 2;
              endY =
                connection.toNode.y + connection.toNode.height + arrowOffset;
            }
          }
        }

        // 创建更平滑的贝塞尔曲线连接，避免遮挡卡片
        const finalDx = endX - startX;
        const finalDy = endY - startY;
        const finalDistance = Math.sqrt(finalDx * finalDx + finalDy * finalDy);

        // 根据距离和节点位置调整控制点，确保线条不穿过卡片
        const controlOffset = Math.min(finalDistance * 0.4, 120);

        let cp1X, cp1Y, cp2X, cp2Y;

        // 检查是否需要绕过节点
        const needsDetour = this.checkIfLineIntersectsNodes(
          startX,
          startY,
          endX,
          endY
        );

        if (needsDetour) {
          // 需要绕行的情况，使用更大的控制点偏移
          const detourOffset = Math.max(controlOffset * 1.5, 80);

          if (Math.abs(finalDx) > Math.abs(finalDy)) {
            // 水平方向绕行
            cp1X = startX + (finalDx > 0 ? detourOffset : -detourOffset);
            cp1Y =
              startY + (finalDy > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
            cp2X = endX + (finalDx > 0 ? -detourOffset : detourOffset);
            cp2Y =
              endY + (finalDy > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
          } else {
            // 垂直方向绕行
            cp1X =
              startX + (finalDx > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
            cp1Y = startY + (finalDy > 0 ? detourOffset : -detourOffset);
            cp2X =
              endX + (finalDx > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
            cp2Y = endY + (finalDy > 0 ? -detourOffset : detourOffset);
          }
        } else {
          // 正常连接
          if (Math.abs(finalDx) > Math.abs(finalDy)) {
            // 水平方向连接
            cp1X = startX + (finalDx > 0 ? controlOffset : -controlOffset);
            cp1Y = startY;
            cp2X = endX + (finalDx > 0 ? -controlOffset : controlOffset);
            cp2Y = endY;
          } else {
            // 垂直方向连接
            cp1X = startX;
            cp1Y = startY + (finalDy > 0 ? controlOffset : -controlOffset);
            cp2X = endX;
            cp2Y = endY + (finalDy > 0 ? -controlOffset : controlOffset);
          }
        }

        const newPath = `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`;

        // 更新连接线路径
        this.$set(this.customConnections[index], "path", newPath);
      });
    },

    // 更新与特定节点相关的连接线
    updateConnectionsForNode(node) {
      this.customConnections.forEach((connection, index) => {
        // 检查该节点是否参与此连接
        if (
          connection.fromNode.id === node.id ||
          connection.toNode.id === node.id
        ) {
          // 重新计算连接线路径
          const startX = connection.fromNode.x + connection.fromNode.width / 2;
          const startY = connection.fromNode.y + connection.fromNode.height / 2;

          // 使用优化的箭头指向算法
          const arrowOffset = 8; // 减少箭头偏移量，让箭头更贴近节点
          let endX, endY;

          // 计算两个节点中心的距离和角度
          const dx = connection.toNode.x + connection.toNode.width / 2 - startX;
          const dy =
            connection.toNode.y + connection.toNode.height / 2 - startY;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance === 0) return; // 避免除零错误

          // 计算箭头应该指向的节点边界点
          const intersections = this.getNodeIntersections(
            connection.fromNode,
            connection.toNode
          );

          if (intersections.length > 0) {
            // 选择距离起点最近的交点
            const closestIntersection = intersections.reduce(
              (closest, current) => {
                const distToStart = Math.sqrt(
                  Math.pow(current.x - startX, 2) +
                    Math.pow(current.y - startY, 2)
                );
                const closestDist = Math.sqrt(
                  Math.pow(closest.x - startX, 2) +
                    Math.pow(closest.y - startY, 2)
                );
                return distToStart < closestDist ? current : closest;
              }
            );

            endX = closestIntersection.x;
            endY = closestIntersection.y;
          } else {
            // 备用方案：使用简化的方向判断
            if (Math.abs(dx) > Math.abs(dy)) {
              // 水平方向连接
              if (dx > 0) {
                endX = connection.toNode.x - arrowOffset;
                endY = connection.toNode.y + connection.toNode.height / 2;
              } else {
                endX =
                  connection.toNode.x + connection.toNode.width + arrowOffset;
                endY = connection.toNode.y + connection.toNode.height / 2;
              }
            } else {
              // 垂直方向连接
              if (dy > 0) {
                endX = connection.toNode.x + connection.toNode.width / 2;
                endY = connection.toNode.y - arrowOffset;
              } else {
                endX = connection.toNode.x + connection.toNode.width / 2;
                endY =
                  connection.toNode.y + connection.toNode.height + arrowOffset;
              }
            }
          }

          // 创建更平滑的贝塞尔曲线连接，避免遮挡卡片
          const finalDx = endX - startX;
          const finalDy = endY - startY;
          const finalDistance = Math.sqrt(
            finalDx * finalDx + finalDy * finalDy
          );

          // 根据距离和节点位置调整控制点，确保线条不穿过卡片
          const controlOffset = Math.min(finalDistance * 0.4, 120);

          let cp1X, cp1Y, cp2X, cp2Y;

          // 检查是否需要绕过节点
          const needsDetour = this.checkIfLineIntersectsNodes(
            startX,
            startY,
            endX,
            endY
          );

          if (needsDetour) {
            // 需要绕行的情况，使用更大的控制点偏移
            const detourOffset = Math.max(controlOffset * 1.5, 80);

            if (Math.abs(finalDx) > Math.abs(finalDy)) {
              // 水平方向绕行
              cp1X = startX + (finalDx > 0 ? detourOffset : -detourOffset);
              cp1Y =
                startY +
                (finalDy > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
              cp2X = endX + (finalDx > 0 ? -detourOffset : detourOffset);
              cp2Y =
                endY + (finalDy > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
            } else {
              // 垂直方向绕行
              cp1X =
                startX +
                (finalDx > 0 ? detourOffset * 0.5 : -detourOffset * 0.5);
              cp1Y = startY + (finalDy > 0 ? detourOffset : -detourOffset);
              cp2X =
                endX + (finalDx > 0 ? -detourOffset * 0.5 : detourOffset * 0.5);
              cp2Y = endY + (finalDy > 0 ? -detourOffset : detourOffset);
            }
          } else {
            // 正常连接
            if (Math.abs(finalDx) > Math.abs(finalDy)) {
              // 水平方向连接
              cp1X = startX + (finalDx > 0 ? controlOffset : -controlOffset);
              cp1Y = startY;
              cp2X = endX + (finalDx > 0 ? -controlOffset : controlOffset);
              cp2Y = endY;
            } else {
              // 垂直方向连接
              cp1X = startX;
              cp1Y = startY + (finalDy > 0 ? controlOffset : -controlOffset);
              cp2X = endX;
              cp2Y = endY + (finalDy > 0 ? -controlOffset : controlOffset);
            }
          }

          const newPath = `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`;

          // 更新连接线路径
          this.$set(this.customConnections[index], "path", newPath);
        }
      });
    },
  },
};
</script>

<style lang="scss" scoped>
:deep() {
  .strategy-dialog {
    .el-dialog {
      position: fixed !important;
      top: 0 !important;
      right: 0 !important;
      left: auto !important;
      bottom: 0 !important;
      margin: 0 !important;
      height: 100vh !important;
      max-height: 100vh !important;
      transform: translateX(100%) !important;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
      border-radius: 0 !important;
      box-shadow: -2px 0 8px rgba(0, 0, 0, 0.15) !important;
    }
    &.show .el-dialog {
      transform: translateX(0) !important;
    }
    .el-dialog__header {
      padding: 20px 20px 10px 20px !important;
      border-bottom: 1px solid #e4e7ed !important;
    }
    .el-dialog__body {
      padding: 0px !important;
      height: calc(100vh - 120px) !important;
      overflow: hidden !important;
    }
    .el-dialog__footer {
      padding: 10px 20px 20px 20px !important;
      border-top: 1px solid #e4e7ed !important;
      position: absolute !important;
      bottom: 0 !important;
      left: 0 !important;
      right: 0 !important;
      background: white !important;
    }
  }
}

.dialog-content {
  height: 100%;
  display: flex;
  flex-direction: column;
  .strategy-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px;
    border-bottom: 1px solid #e4e7ed;
    background: #fafafa;
    .strategy-form {
      display: flex;
      align-items: center;
      .el-form-item {
        margin-bottom: 0;
        margin-right: 20px;
      }
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 15px;
      .layout-toggle {
        .el-radio-group {
          .el-radio-button__inner {
            padding: 8px 15px;
            font-size: 12px;
          }
        }
      }
    }
  }
  .main-content {
    flex: 1;
    display: flex;
    height: calc(100% - 80px);
    .config-panel {
      width: 25%;
      background: #fafafa;
      border-right: 1px solid #e4e7ed;
      padding: 20px;
      overflow-y: auto;
      flex: 1;
      .config-section {
        h3 {
          margin: 0 0 15px 0;
          color: #333;
          font-size: 16px;
          font-weight: 600;
          border-bottom: 2px solid #07816a;
          padding-bottom: 5px;
        }
        .config-item {
          // margin-bottom: 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #dedede;
          padding: 8px 0;
          width: 100%;
          label {
            min-width: 80px;
            color: #07816a;
            font-size: 14px;
            margin-right: 10px;
          }
          .el-radio-group {
            margin-right: 10px;
          }
          .el-select,
          .el-input-number {
            margin-right: 10px;
          }
        }
      }
    }
    .mindmap-panel {
      width: 75%;
      background: #fff;
      position: relative;
      display: flex;
      flex-direction: column;
      .mindmap-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 20px;
        background: #f8f9fa;
        border-bottom: 1px solid #e4e7ed;
        .toolbar-left {
          display: flex;
          align-items: center;
          gap: 15px;
          .toolbar-title {
            font-size: 14px;
            font-weight: 600;
            color: #333;
          }
          .toolbar-tip {
            font-size: 12px;
            color: #666;
          }
        }
        .toolbar-right {
          .el-button {
            background: #1890ff;
            border-color: #1890ff;
            color: #fff;
            &:hover {
              background: #40a9ff;
              border-color: #40a9ff;
            }
          }
        }
      }
      .mindmap-container {
        flex: 1;
        width: 100%;
        height: 100%;
        overflow: auto;
        position: relative;
        border: 1px solid #e4e7ed;
        border-radius: 4px;
        // 确保可以上下左右滚动
        overflow-x: auto;
        overflow-y: auto;
        // 优化滚动体验
        scroll-behavior: smooth;
        // 自定义滚动条样式
        &::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        &::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 4px;
        }
        &::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 4px;
          &:hover {
            background: #a8a8a8;
          }
        }
        .mindmap-svg {
          // 使用实际计算的尺寸，确保内容可以滚动
          width: 100%;
          height: 100%;
          min-width: 1200px;
          min-height: 800px;
          transition: all 0.3s ease;
          // 确保内容可见
          overflow: visible;
          display: block;
          .node-group {
            cursor: move;
            user-select: none;
            &:hover {
              .action-btn {
                opacity: 1;
              }
            }
            &.active {
              .node-id {
                font-weight: bold;
                fill: #1890ff;
              }
            }
            &.dragging {
              cursor: grabbing;
              opacity: 0.8;
              rect {
                stroke: #1890ff;
                stroke-width: 3;
                line-height: 30px;
                filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.2));
              }
            }
            .node-id {
              font-size: 12px;
              font-weight: bold;
              fill: #333;
            }
            .node-round {
              font-size: 14px;
              font-weight: bold;
              fill: #1890ff;
            }
            .node-detail {
              font-size: 12px;
              fill: #666;
              line-height: 30px;
              margin-bottom: 10px;
            }
            .node-actions {
              .action-btn {
                opacity: 0;
                transition: opacity 0.2s;
                cursor: pointer;
                &:hover {
                  fill: #f0f0f0;
                }
              }
              .action-icon {
                font-size: 10px;
                cursor: pointer;
                pointer-events: none;
              }
            }
            .add-btn {
              cursor: pointer;
              transition: fill 0.2s ease;
              &:hover:not(.disabled) {
                fill: #40a9ff;
              }
              &.disabled {
                cursor: not-allowed;
                opacity: 0.6;
              }
            }
            .add-icon {
              font-size: 14px;
              font-weight: bold;
              cursor: pointer;
              pointer-events: none;
            }
            .connect-btn {
              &:hover {
                fill: #e6f7ff;
                stroke: #40a9ff;
              }
            }
          }
          .connections {
            path {
              transition: stroke 0.2s;
              &:hover {
                stroke: #1890ff;
                stroke-width: 3;
              }
            }
            .custom-connection {
              cursor: pointer;
              transition: all 0.2s;
              &:hover {
                stroke: #ff4757;
                stroke-width: 4;
                filter: drop-shadow(0 2px 4px rgba(255, 107, 107, 0.3));
              }
            }
            .connection-preview {
              animation: dash 1s linear infinite;
            }
          }

          @keyframes dash {
            to {
              stroke-dashoffset: -10;
            }
          }

          // Tooltip样式
          .tooltip-group {
            pointer-events: none;
            z-index: 1000;

            .tooltip-bg {
              transition: opacity 0.2s ease;
            }

            .tooltip-text {
              font-family: Arial, sans-serif;
              white-space: nowrap;
              transition: opacity 0.2s ease;
            }
          }
        }
      }
    }
  }
}

:deep() {
  .el-form-item__label {
    text-align: left;
  }
  .el-form-item {
    margin-bottom: 0;
  }
  .el-input__inner {
    height: 30px;
    border-color: #d9d9d9;
  }
  .el-select .el-input__inner {
    height: 30px;
  }
  .el-input-number .el-input__inner {
    height: 30px;
  }
  .el-time-picker .el-input__inner {
    height: 30px;
  }
  .el-checkbox__label {
    color: #07816a;
  }
  .el-checkbox__input.is-checked + .el-checkbox__label {
    color: #07816a !important;
  }
  .ellipsis-input {
    .el-input__inner {
      white-space: nowrap; /* 防止文本换行 */
      overflow: hidden; /* 隐藏溢出内容 */
      text-overflow: ellipsis; /* 溢出时显示省略号 */
    }
  }
}

/* 现代化数字输入框样式 */
:deep() {
  .el-input-number {
    border-radius: 12px !important;
    overflow: hidden !important;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06) !important;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;

    &:hover {
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12) !important;
      transform: translateY(-1px) !important;
    }

    .el-input__inner {
      border: none !important;
      background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%) !important;
      border-radius: 12px 0 0 12px !important;
      font-size: 15px !important;
      font-weight: 500 !important;
      color: #2d3748 !important;
      padding: 12px 16px !important;
      text-align: center !important;
      transition: all 0.3s ease !important;

      &:focus {
        background: linear-gradient(
          135deg,
          #ffffff 0%,
          #f7fafc 100%
        ) !important;
        box-shadow: inset 0 0 0 2px #07816a !important;
      }

      &::placeholder {
        color: #a0aec0 !important;
        font-weight: 400 !important;
      }
    }

    .el-input-number__decrease,
    .el-input-number__increase {
      background: linear-gradient(135deg, #07816a 0%, #0a9b6b 100%) !important;
      border: none !important;
      color: #ffffff !important;
      width: 32px !important;
      height: 100% !important;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
      position: relative !important;

      &:hover {
        background: linear-gradient(
          135deg,
          #0a9b6b 0%,
          #07816a 100%
        ) !important;
        transform: scale(1.05) !important;
      }

      &:active {
        transform: scale(0.95) !important;
        background: linear-gradient(
          135deg,
          #065f47 0%,
          #07816a 100%
        ) !important;
      }

      &::before {
        content: "" !important;
        position: absolute !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) !important;
        width: 0 !important;
        height: 0 !important;
        border-left: 4px solid transparent !important;
        border-right: 4px solid transparent !important;
      }
    }

    .el-input-number__increase {
      border-radius: 0 12px 12px 0 !important;

      &::before {
        border-bottom: 6px solid #ffffff !important;
      }
    }

    .el-input-number__decrease {
      border-radius: 12px 0 0 12px !important;

      &::before {
        border-top: 6px solid #ffffff !important;
      }
    }

    /* 禁用状态 */
    &.is-disabled {
      opacity: 0.6 !important;
      box-shadow: none !important;

      .el-input__inner {
        background: #f5f5f5 !important;
        color: #999 !important;
      }

      .el-input-number__decrease,
      .el-input-number__increase {
        background: #e2e8f0 !important;
        color: #a0aec0 !important;
      }
    }
  }
}

/* 配置项整体美化 */
.config-item {
  display: flex !important;
  align-items: center !important;
  // padding: 10px 0 !important;
  border-bottom: 1px solid #f0f0f0 !important;
  transition: all 0.3s ease !important;

  &:hover {
    background-color: rgba(7, 129, 106, 0.02) !important;
    border-radius: 8px !important;
    padding-left: 8px !important;
    padding-right: 8px !important;
  }

  &:last-child {
    border-bottom: none !important;
  }

  .el-input-number {
    margin-right: 16px !important;
    flex-shrink: 0 !important;
  }

  label {
    font-weight: 600 !important;
    color: #07816a !important;
    margin-right: 16px !important;
    min-width: 100px !important;
    font-size: 14px !important;
    // letter-spacing: 0.5px !important;
    position: relative !important;

    &::after {
      content: "" !important;
      position: absolute !important;
      bottom: -2px !important;
      left: 0 !important;
      width: 0 !important;
      height: 2px !important;
      background: linear-gradient(90deg, #07816a, #0a9b6b) !important;
      transition: width 0.3s ease !important;
    }
  }

  &:hover label::after {
    width: 100% !important;
  }

  span {
    color: #64748b !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    margin-left: 8px !important;
    padding: 4px 8px !important;
    background: rgba(100, 116, 139, 0.1) !important;
    border-radius: 6px !important;
    transition: all 0.3s ease !important;
  }

  &:hover span {
    background: rgba(7, 129, 106, 0.1) !important;
    color: #07816a !important;
  }

  .el-icon-question {
    margin-left: 12px !important;
    color: #94a3b8 !important;
    font-size: 16px !important;
    cursor: help !important;
    transition: all 0.3s ease !important;

    &:hover {
      color: #07816a !important;
      transform: scale(1.1) !important;
    }
  }

  .unit-label {
    margin-left: 8px !important;
    padding: 4px 8px !important;
    background: rgba(7, 129, 106, 0.1) !important;
    color: #07816a !important;
    font-size: 12px !important;
    font-weight: 500 !important;
    border-radius: 6px !important;
    transition: all 0.3s ease !important;
    letter-spacing: 0.5px !important;
    white-space: nowrap;
  }

  .help-icon {
    margin-left: 8px !important;
    color: #94a3b8 !important;
    font-size: 14px !important;
    cursor: help !important;
    transition: all 0.3s ease !important;

    &:hover {
      color: #07816a !important;
      transform: scale(1.2) !important;
    }
  }
}
:deep() {
  .invalidTime {
    width: 90px;
    .el-input__inner {
      padding-left: 10px;
    }
    .el-input__prefix {
      display: none;
    }
  }
}
</style>