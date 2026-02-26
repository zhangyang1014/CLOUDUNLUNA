import TaskGroupSettings from "../../components/TaskGroupSettings.vue";
import taskOpions from "@/options/task";
import { getParamsList, getTenantList } from "@/pages/CallManagement/OutreachTasks/lib";
import { getStrateryDetail } from "@/pages/CallManagement/OutreachStrategies/lib";
import {
  getLunaLabel,
  getRobotList,
  addStratery,
  getivrList,
  getWabaList,
  editStratery,
  getLineList,
  addStrateryDraft,
  getDefaultLine
} from "@/pages/CallManagement/OutreachStrategies/lib";
import { trimInput } from "@/utils/inputUtils";
import { generateRandomHexString } from "@/utils/random";
import {
  convertToVueFlowNodes,
  convertFromVueFlowNodes,
  convertToVueFlowEdges,
  extractConnectionsFromEdges,
  updateNodeChildren,
  getStartNodeEdge,
  createStartNode,
  convertToBackendFormat
} from "./vueFlowAdapter";
import { MarkerType } from '@vue-flow/core';
import { createKeyboardHandler } from './keyboardHandlers';
import { createHistoryManager } from './historyManager';
import { createNodeEventHandlers } from './nodeEventHandlers';

export default {
  name: "AddStrategy",
  components: { TaskGroupSettings },
  props: {
    modelValue: { type: Boolean, default: false },
    type: { type: String, default: 'add' },
    id: {},
    status: {}
  },
  data() {
    return {
      wabaList: [],
      strategyForm: {
        name: "",
        line: "",
        projectName: '',
        type: "",
        lunaLabel: ["ALL"],
        phoneType: "",
        method: "",
        robotName: "",
        ivrTmplId: "",
        waba: null, // whatsapp 话术对象
        dispose: "NONE", // 是否识别语音信箱：NONE（不勾选，默认）、ROS（勾选）
        timeType: "",
        startTime: "",
        startTimeList: 'null',
        endTime: "",
        interval: null,
        maxCount: null,
        sameNumberNotSimultaneous: "",
        invalidDelayCall: false,
        invalidStartTime: "",
        invalidEndTime: "",
        roundId: "",
        identity: generateRandomHexString(),
        point: 'ALL'
      },
      isAdmin: JSON.parse(localStorage.getItem('userInfo')).admin == true,
      lineList: [],
      submitDraftCount: 0,
      isOverflow: false,
      ivrList: [],
      title: '新增策略',
      tenantList: [],
      currentStrategyId: null, // 用于存储当前的策略ID（草稿保存后的ID）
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
      labelList: [],
      // 思维导图数据
      selectedNodeId: 13244,
      currentRound: 1, // 当前轮次
      // 所有节点的扁平数组（用于显示）
      nodes: [
        {
          id: 13244,
          x: 400, // 调整X坐标使其与开始节点更接近对齐
          y: 180, // 调整Y坐标，留出足够空间给连接线
          width: 280,
          height: 160,
          index: 1,
          details: [],
          children: [],
          data: {
            lunaLabel: ['ALL'], // Round 1 默认使用 'ALL'
            phoneType: "",
            method: "",
            robotName: "",
            ivrTmplId: "",
            waba: null,
            dispose: "NONE",
            timeType: "",
            startTime: "",
            endTime: "",
            interval: null,
            maxCount: null,
            sameNumberNotSimultaneous: false,
            paramsList: [],
            index: 1
          },
          identity: generateRandomHexString(),
          point: 'ALL'
        },
      ],
      // Vue Flow 相关数据
      vueFlowNodes: [], // Vue Flow 节点
      vueFlowEdges: [], // Vue Flow 边
      vueFlowReady: false, // Vue Flow 是否准备好
      startNodePosition: { x: 100, y: 50 }, // 开始节点位置（与第一个节点X对齐）
      showMiniMap: true, // 控制缩略地图显示
      showTimeAxis: false, // 控制时间轴显示（默认隐藏）
      // 防止循环更新的标志
      isUpdatingNodeDetails: false,
      // 强制更新计算属性的标志
      forceUpdateParams: 0,
      // 自定义连接关系
      customConnections: [],
      // 连接拖拽状态（Vue Flow 需要）
      isConnecting: false,
      connectionStart: null,
      // 轮次校验错误状态
      nodeValidationErrors: {}, // 存储每个节点的校验错误状态
      lastIntervalErrorShown: false, // 记录是否已经显示过时间间隔错误提示（避免重复提示）
      // 历史记录管理
      history: [], // 历史记录栈
      historyIndex: -1, // 当前历史记录索引
      maxHistorySize: 50, // 最大历史记录数量
      isRestoringHistory: false, // 是否正在恢复历史记录
      // 删除节点标志（用于区分是用户确认删除还是Vue Flow默认行为）
      isDeletingNode: false,
      // 时间轴选中的节点ID列表（用于高亮相同时间的多个轮次）
      timeAxisSelectedNodeIds: [],
      // 简化版/复杂版切换
      isSimplifiedMode: false, // 是否使用简化版配置（true=简化版，false=复杂版）
      // 简化版中的连线状态
      simplifiedConnecting: false, // 是否正在连线
      simplifiedConnectionStart: null,
      // 保存草稿的定时器
      draftTimer: null, // 连线起始节点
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
          name: param.name, // 保存name字段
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
          name: param.name, // 保存name字段
          list: [...param.list],
          showLabel: false,
          valueLabel: [],
        }));
      }
      // 返回节点保存的参数配置
      return this.selectedNode.data.paramsList.map((param) => ({
        paramKey: param.paramKey,
        name: param.name, // 保存name字段
        list: [...param.list],
        showLabel: param.showLabel || false,
        valueLabel: param.valueLabel || [],
      }));
    },
    // 是否可以新增轮次
    canAddNewRound() {
      // 检查Luna标签是否填写
      if (!this.strategyForm.lunaLabel || (Array.isArray(this.strategyForm.lunaLabel) && this.strategyForm.lunaLabel.length === 0)) {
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
    // 是否可以撤回
    canUndo() {
      return this.historyIndex > 0;
    },
    // 是否可以重做
    canRedo() {
      return this.historyIndex < this.history.length - 1;
    },
  },
  mounted() {
    // Vue Flow 初始化相关逻辑（如果需要可以在这里添加）
    // 初始化各个模块的处理器
    this.keyboardHandler = createKeyboardHandler(this);
    this.historyManager = createHistoryManager(this);
    this.nodeEventHandlers = createNodeEventHandlers(this);
    // 绑定键盘事件处理方法
    this.handleKeyDown = this.keyboardHandler.handleKeyDown.bind(this.keyboardHandler);
  },
  beforeDestroy() {
    // 清除保存草稿的定时器
    if (this.draftTimer) {
      clearInterval(this.draftTimer);
      this.draftTimer = null;
    }
    // 移除键盘事件监听（捕获阶段）
    if (this.handleKeyDown) {
      document.removeEventListener('keydown', this.handleKeyDown, true);
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        // 对话框打开时添加键盘事件监听（使用捕获阶段，确保在Vue Flow之前处理）
        this.$nextTick(() => {
          // Vue Flow 自动处理布局
          document.addEventListener('keydown', this.handleKeyDown, true); // true表示捕获阶段
        });
      } else {
        // 对话框关闭时移除键盘事件监听
        document.removeEventListener('keydown', this.handleKeyDown, true);
      }
    },
    strategyForm: {
      handler(newVal, oldVal) {
        // 如果号码打散改变且当前是第一轮，同步到所有其他轮次
        if (oldVal && newVal.sameNumberNotSimultaneous !== oldVal.sameNumberNotSimultaneous && this.currentRound === 1) {
          const newValue = newVal.sameNumberNotSimultaneous;
          // 更新所有其他轮次的号码打散
          this.nodes.forEach(node => {
            if (node.index > 1 && node.data) {
              node.data.sameNumberNotSimultaneous = newValue;
            }
          });
          // 同步到 Vue Flow
          this.$nextTick(() => {
            this.syncToVueFlow();
          });
        }
        this.updateSelectedNodeDetails();
      },
      deep: true
    },
    // 监听选中节点变化，同步到左侧配置
    selectedNodeId(newVal) {
      this.syncNodeToLeftConfig();
    },
  },
  methods: {
    getLineList() {
      getLineList().then(res => {
        this.lineList = res.data
      })
    },
    // 格式化时间，确保秒数为 00
    formatTimeWithZeroSeconds(value) {
      if (!value) return value;
      // 如果已经是 HH:mm:00 格式，直接返回
      if (typeof value === 'string' && /^\d{2}:\d{2}:00$/.test(value)) {
        return value;
      }
      // 如果是 HH:mm:ss 格式，替换秒数为 00
      if (typeof value === 'string' && /^\d{2}:\d{2}:\d{2}$/.test(value)) {
        return value.replace(/:\d{2}$/, ':00');
      }
      // 如果是 HH:mm 格式，添加 :00
      if (typeof value === 'string' && /^\d{2}:\d{2}$/.test(value)) {
        return value + ':00';
      }
      return value;
    },

    // 输入时的数字过滤：允许临时为空，其他字符过滤为数字
    validatePositiveNumber(field, value) {
      const str = String(value ?? '');
      // 允许清空
      if (str === '') {
        this.strategyForm[field] = '';
        return;
      }
      // 过滤非数字字符
      const clean = str.replace(/[^0-9]/g, '');
      if (clean === '') {
        this.strategyForm[field] = '';
        return;
      }
      // 即时保持为整数，但不强制最小值
      this.strategyForm[field] = parseInt(clean, 10);
    },

    // 失焦时的强校验：空置为 null，<=0 归 1
    enforcePositiveNumber(field) {
      const raw = this.strategyForm[field];
      if (raw === '' || raw === undefined || raw === null) {
        this.strategyForm[field] = null;
        return;
      }
      const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
      if (isNaN(num) || num <= 0) {
        this.strategyForm[field] = 1;
      } else {
        this.strategyForm[field] = num;
      }
    },

    onNumberBlur(field) {
      this.enforcePositiveNumber(field);
    },
    // 处理号码打散变化（复杂版）
    handleSameNumberNotSimultaneousChange(value) {
      // 如果当前是第一轮，同步到所有其他轮次
      if (this.currentRound === 1) {
        this.strategyForm.sameNumberNotSimultaneous = value;
        // 更新所有其他轮次的号码打散
        this.nodes.forEach(node => {
          if (node.index > 1 && node.data) {
            node.data.sameNumberNotSimultaneous = value;
          }
        });
        // 同步到 Vue Flow
        this.$nextTick(() => {
          this.updateSelectedNodeDetails();
          this.syncToVueFlow();
        });
      }
    },
    // 根据ID获取话术名称（用于tooltip显示）
    getIvrNameById(id) {
      if (!id || !this.ivrList || this.ivrList.length === 0) {
        return '';
      }
      const item = this.ivrList.find(item => item.id === id);
      return item ? item.name : '';
    },
    // 获取 whatsapp 话术名称（用于tooltip显示）
    getWabaName() {
      if (!this.strategyForm.waba) {
        return '';
      }
      return this.strategyForm.waba.templateName || '';
    },
    projectChange () {
      // 清空机器人列表
      this.robotList = []
      // 重新获取机器人列表
      this.getRobotList()
      this.getivrList()
      this.getWabaList() // 获取 whatsapp 话术列表
      this.strategyForm.robotName = ''
      this.strategyForm.ivrTmplId = ''
      this.strategyForm.waba = null
      
      // 清空所有节点中的触达相关字段
      this.nodes.forEach((item) => {
        if (item.data) {
          item.data.robotName = ''
          item.data.ivrTmplId = ''
          item.data.waba = null
        }
      })
      this.nodes.forEach((node) => {
        if (node.details) {
          const robotNameIndex = node.details.findIndex(d => d.key === '机器人名称')
          if (robotNameIndex !== -1) {
            node.details[robotNameIndex].value = '无'
          }
          const ivrNameIndex = node.details.findIndex(d => d.key === '话术名称')
          if (ivrNameIndex !== -1) {
            node.details[ivrNameIndex].value = '无'
          }
        }
      })
      
      // 更新当前选中节点的显示
      this.updateSelectedNodeDetails();
      // 强制更新视图
      this.$forceUpdate();
    },
    typeChange () {
      // 清空机器人列表
      this.labelList = []
      // 重新获取机器人列表
      this.getLunaLabel()
      
      // 清空所有节点中除了第一轮之外的 lunaLabel 字段
      this.nodes.forEach((node) => {
        // 不是第一轮的节点需要清空 lunaLabel
        if (node.index && node.index !== 1 && node.data) {
          node.data.lunaLabel = []
        }
      })
      
      // 如果当前选中的不是第一轮节点，清空左侧配置面板的 lunaLabel
      if (this.selectedNode && this.selectedNode.index && this.selectedNode.index !== 1) {
        this.strategyForm.lunaLabel = []
      }
      
      // 更新当前选中节点的显示
      this.updateSelectedNodeDetails();
      // 强制更新视图
      this.$forceUpdate();
    },
    // 处理输入框空格trim - 使用公共方法
    trimInput(field) {
      trimInput(this.strategyForm, field);
    },
    // 检查输入内容是否溢出
    checkOverflow() {
      this.$nextTick(() => {
        const input = this.$refs.inputRef.$el.querySelector('input');
        if (input) {
          // 比较输入框的scrollWidth和clientWidth判断是否溢出
          this.isOverflow = input.scrollWidth > input.clientWidth;
        }
      });
    },
    getTenantList() {
      getTenantList().then(res => {
        this.tenantList = res.data
      })
    },
    changeMethods() {
      // 切换为机器人时，清除话术名称（机器人不需要话术）
      if (this.strategyForm.method === 'robot') {
        this.strategyForm.ivrTmplId = '';
        this.strategyForm.dispose = 'NONE'; // 重置语音信箱识别设置
        this.strategyForm.waba = null; // 清空 whatsapp 话术
      }
      // 切换为 whatsapp 时，清空 ai 和 ivr 相关字段
      if (this.strategyForm.method === 'whatapps') {
        this.strategyForm.robotName = ''; // 清空 ai
        this.strategyForm.ivrTmplId = ''; // 清空 ivr
        this.strategyForm.dispose = 'NONE';
        this.getWabaList(); // 获取 whatsapp 话术列表
      }
      // IVR可以同时有机器人和话术，所以不用清除
      // 如果切换为IVR且dispose未设置，使用默认值NONE
      if (this.strategyForm.method === 'ivr' && !this.strategyForm.dispose) {
        this.strategyForm.dispose = 'NONE';
        this.strategyForm.waba = null; // 清空 whatsapp 话术
      }
      this.$forceUpdate()
    },
    // 处理时间类型切换（复杂版）
    handleTimeTypeChange(newTimeType) {
      const oldTimeType = this.strategyForm.timeType;
      
      // 如果从 interval_f 改回 fixed，清理间隔时间相关字段
      if (oldTimeType === 'interval_f' && newTimeType === 'fixed') {
        this.strategyForm.startTimeList = '';
        this.strategyForm.invalidStartTime = '';
        this.strategyForm.invalidEndTime = '';
        this.strategyForm.invalidDelayCall = false;
        // 清空策略级别的开始时间（用于固定时间类型）
        this.strategyForm.startTime = '';
        this.strategyForm.endTime = '';
        
        // 清理第一轮节点的时间字段
        const firstRoundNode = this.nodes.find(n => n.index === 1);
        if (firstRoundNode && firstRoundNode.data) {
          firstRoundNode.data.startTime = '';
          firstRoundNode.data.endTime = '';
          firstRoundNode.data.timeType = 'fixed';
        }
      }
      // 如果从 fixed 改回 interval_f，清理固定时间相关字段
      else if (oldTimeType === 'fixed' && newTimeType === 'interval_f') {
        this.strategyForm.startTime = '';
        this.strategyForm.endTime = '';
        
        // 清理第一轮节点的固定时间字段
        const firstRoundNode = this.nodes.find(n => n.index === 1);
        if (firstRoundNode && firstRoundNode.data) {
          firstRoundNode.data.startTime = '';
          firstRoundNode.data.endTime = '';
          firstRoundNode.data.timeType = 'interval_f';
        }
      }
      
      // 更新节点详情显示
      this.$nextTick(() => {
        this.updateSelectedNodeDetails();
        this.syncToVueFlow();
      });
    },
    // 处理开始时间变化
    handleStartTimeChange(value) {
      // 确保秒数为 00
      const formattedValue = this.formatTimeWithZeroSeconds(value);
      if (formattedValue !== value) {
        this.$nextTick(() => {
          this.strategyForm.startTime = formattedValue;
        });
      }
      if (formattedValue && this.strategyForm.endTime) {
        this.validateTimeRange(formattedValue, this.strategyForm.endTime);
      }
      // 更新节点数据后，重新验证轮次间隔时间
      this.$nextTick(() => {
        this.updateSelectedNodeDetails();
        this.checkRoundIntervalTime();
        this.syncToVueFlow();
      });
    },
    // 处理结束时间变化
    handleEndTimeChange(value) {
      // 确保秒数为 00
      const formattedValue = this.formatTimeWithZeroSeconds(value);
      if (formattedValue !== value) {
        this.$nextTick(() => {
          this.strategyForm.endTime = formattedValue;
        });
      }
      if (formattedValue && this.strategyForm.startTime) {
        this.validateTimeRange(this.strategyForm.startTime, formattedValue);
      }
      // 更新节点数据后，重新验证轮次间隔时间
      this.$nextTick(() => {
        this.updateSelectedNodeDetails();
        this.checkRoundIntervalTime();
        this.syncToVueFlow();
      });
    },
    // 处理有效时段开始时间变化
    // 注意：间隔时间的有效时段秒数不格式化，保持原样
    handleInvalidStartTimeChange(value) {
      // 间隔时间的有效时段不格式化秒数，直接使用原值
      if (value && this.strategyForm.invalidEndTime) {
        this.validateInvalidTimeRange(value, this.strategyForm.invalidEndTime);
      }
    },
    // 处理有效时段结束时间变化
    // 注意：间隔时间的有效时段秒数不格式化，保持原样
    handleInvalidEndTimeChange(value) {
      // 间隔时间的有效时段不格式化秒数，直接使用原值
      if (value && this.strategyForm.invalidStartTime) {
        this.validateInvalidTimeRange(this.strategyForm.invalidStartTime, value);
      }
    },
    // 验证时间范围
    validateTimeRange(startTime, endTime) {
      if (startTime && endTime) {
        const start = new Date(`2000-01-01 ${startTime}`);
        const end = new Date(`2000-01-01 ${endTime}`);
        if (start >= end) {
          this.$message.error('开始时间不能大于等于结束时间');
          // 可以选择清空其中一个时间或者自动调整
          // 这里选择清空结束时间
          this.strategyForm.endTime = '';
        }
      }
    },
    // 验证有效时段时间范围
    validateInvalidTimeRange(startTime, endTime) {
      if (startTime && endTime) {
        const start = new Date(`2000-01-01 ${startTime}`);
        const end = new Date(`2000-01-01 ${endTime}`);
        if (start >= end) {
          this.$message.error('有效时段结束时间不能小于等于开始时间');
          // 清空结束时间
          this.strategyForm.invalidEndTime = '';
        }
      }
    },
    getDefaultLine () {
      if (!this.strategyForm.line) {
        getDefaultLine().then(result => {
          this.strategyForm.line = result.data
        })
      }
    },
    open() {
      // 初始化 currentStrategyId
      this.currentStrategyId = this.id || null;
      // 清空 Vue Flow 相关数据，确保重新初始化
      this.vueFlowNodes = [];
      this.vueFlowEdges = [];
      this.vueFlowReady = false;
      // 如果基础数据还没有加载，则加载它们
      this.getTenantList()
      this.getLineList()
      const promises = [];
      this.nodes = [
        {
          id: 13244,
          x: 280,
          y: 180,
          width: 280,
          height: 160,
          index: 1,
          details: [],
          children: [],
          data: {
            lunaLabel: ['ALL'], // Round 1 默认使用 'ALL'
            phoneType: "",
            method: "",
            robotName: "",
            ivrTmplId: "",
            waba: null,
            dispose: "NONE",
            timeType: "",
            startTime: "",
            endTime: "",
            interval: null,
            maxCount: null,
            sameNumberNotSimultaneous: false,
            paramsList: [],
            index: 1
          },
          identity: generateRandomHexString(),
          point: 'ALL'
        },
      ]
      if (!this.labelList || this.labelList.length === 0) {
        // promises.push();
      }
      if (!this.paramsList || this.paramsList.length === 0) {
        promises.push(this.getParamsList());
      }
      if (!this.robotList || this.robotList.length === 0) {
        // promises.push(this.getRobotList());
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
      this.updateSelectedNodeDetails()
      // 初始化 Vue Flow（开始节点位置会在 syncToVueFlow 中自动计算）
      this.$nextTick(() => {
        this.syncToVueFlow();
        // 初始化历史记录
        this.initHistory();
      });
      
      if (this.type === 'add') {
        this.title = '新增策略'
        // 新增策略时刷新参数列表
        this.getDefaultLine()
        this.getParamsList()
      } else if (this.type === 'view') {
        this.title = '查看策略'
        this.getStrateryDetail()
      } else if (this.type === 'edit') {
        this.title = '编辑策略'
        this.getStrateryDetail()
      }
      if (this.type === 'add' || this.status === 'DRAT') {
        // 先清除之前的定时器（如果存在）
        if (this.draftTimer) {
          clearInterval(this.draftTimer);
        }
        this.draftTimer = setInterval(() => {
          this.saveStrategy('draft')
        }, 30000);
      }
    },
    getLunaLabel() {
        return getLunaLabel({functionType: this.strategyForm.type}).then((res) => {
          this.labelList = res.data;
        })
    },
    getStrateryDetail() {
      const strategyId = this.currentStrategyId || this.id;
      getStrateryDetail({ callStrategyId: strategyId }).then((res => {
        // 调用渲染策略详情的方法
        this.renderStrategyDetails(res.data);
      }))
    },
    getRobotList() {
      let data = {
        authId: this.strategyForm.projectName,
      };
      return getRobotList(data).then((res) => {
        this.robotList = res.data;
      })
    },
    getWabaList() {
      if (!this.strategyForm.projectName) {
        this.wabaList = [];
        return Promise.resolve();
      }
      let data = {
        authId: this.strategyForm.projectName,
        page: 1,
        pageSize: 100
      };
      return getWabaList(data).then((res) => {
        // 处理分页数据：可能是 res.data、res.data.content 或 res.data.list
        if (res && res.data) {
           this.wabaList = res.data.data 
        } else {
          this.wabaList = [];
        }
      }).catch((err) => {
        console.error('获取 whatsapp 话术列表失败:', err);
        this.wabaList = [];
      })
    },
    getivrList() {
        let data = {
          authId: this.strategyForm.projectName,
        };
        return getivrList(data).then((res) => {
          this.ivrList = res.data.map(item => {
            console.log(JSON.parse(item.content).fst, 'JSON.parse(item.content)');
            return {
              id: item.id,
              name: JSON.parse(item.content).fst
            }
          });
        });
    },
    getParamsList() {
      let data = {
        type: "STRATEGY",
      };
      getParamsList(data).then((res) => {
        console.log('getParamsList API响应:', res.data);
        this.paramsList = res.data.filter(item => item.paramKey).map((item) => {
          console.log('处理参数项:', item.paramKey, 'value:', item.value);
          return {
            ...item,
            list: item.value ? item.value.split(",") : [],
          };
        });
        console.log('处理后的paramsList:', this.paramsList);
        
        // 同步更新当前选中节点的参数配置
        if (this.selectedNode && this.selectedNode.data) {
          const existingParamsList = this.selectedNode.data.paramsList || [];
          this.selectedNode.data.paramsList = this.paramsList.map((param) => {
            const existingParam = existingParamsList.find(p => p.paramKey === param.paramKey);
            return {
              paramKey: param.paramKey,
              name: param.name, // 保存name字段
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
      // 清除保存草稿的定时器
      if (this.draftTimer) {
        clearInterval(this.draftTimer);
        this.draftTimer = null;
      }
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
    selectNode(node) {
      this.selectedNodeId = node.id;
      this.currentRound = node.index;
      // 清除时间轴选中状态（普通选中时，只显示单个节点的时间范围）
      this.timeAxisSelectedNodeIds = [];
      // 同步节点数据到左侧配置
      this.syncNodeToLeftConfig();
      // 强制更新参数配置
      this.forceUpdateParams++;
      // 强制更新时间轴显示（确保背景高亮正确更新）
      this.$nextTick(() => {
        this.$forceUpdate();
      });
    },
    // 重置新轮次配置（只保留策略级配置）
    resetConfigForNewRound() {
      // 重置用户群体配置 - 统一使用数组格式
      this.strategyForm.lunaLabel = [];
      // 重置触达方式配置
      this.strategyForm.phoneType = "";
      this.strategyForm.method = "";
      this.strategyForm.robotName = "";
      this.strategyForm.ivrTmplId = "";
      this.strategyForm.waba = null;
      this.strategyForm.dispose = "NONE";
      // 重置触达时间配置（除了时间类型，其他都重置）
      this.strategyForm.startTime = "";
      this.strategyForm.endTime = "";
      // 重置重拨设置
      this.strategyForm.interval = null;
      this.strategyForm.maxCount = null;
    },
    // 从上一轮复制配置到左侧配置面板（除了时间相关字段）
    copyConfigFromPreviousRound(previousNode) {
      if (!previousNode || !previousNode.data) return;
      
      // 复制用户群体配置
      this.strategyForm.lunaLabel = previousNode.data.lunaLabel ? [...previousNode.data.lunaLabel] : [];
      // 复制触达方式配置
      this.strategyForm.phoneType = previousNode.data.phoneType || "";
      this.strategyForm.method = previousNode.data.method || "";
      this.strategyForm.robotName = previousNode.data.robotName || "";
      this.strategyForm.ivrTmplId = previousNode.data.ivrTmplId || "";
      this.strategyForm.waba = previousNode.data.waba ? JSON.parse(JSON.stringify(previousNode.data.waba)) : null;
      this.strategyForm.dispose = previousNode.data.dispose || "NONE";
      // 复制有效时间延迟设置
      this.strategyForm.invalidDelayCall = previousNode.data.invalidDelayCall || false;
      // 时间相关字段不复制，保持为空，让用户单独配置
      this.strategyForm.startTime = "";
      this.strategyForm.endTime = "";
      this.strategyForm.invalidStartTime = "";
      this.strategyForm.invalidEndTime = "";
      // 强制更新参数配置
      this.forceUpdateParams++;
    },
    // 将左侧配置同步到右侧节点
    updateSelectedNodeDetails() {
      if (!this.selectedNode || this.isUpdatingNodeDetails) return;
      this.isUpdatingNodeDetails = true;
      const node = this.selectedNode;
      const details = [];
      // 保存所有配置数据到节点的data字段
      const nodeData = {
        // 用户群体配置
        lunaLabel: this.strategyForm.lunaLabel,
        identity: this.strategyForm.identity,
        point: this.strategyForm.point,
        // 触达方式配置
        phoneType: this.strategyForm.phoneType,
        method: this.strategyForm.method,
        robotName: this.strategyForm.robotName,
        ivrTmplId: this.strategyForm.ivrTmplId,
        waba: this.strategyForm.waba, // whatsapp 话术对象
        dispose: this.strategyForm.dispose,
        // 触达时间配置
        timeType: this.strategyForm.timeType,
        startTime: this.strategyForm.startTime,
        endTime: this.strategyForm.endTime,
        // 有效时段（间隔时间类型使用）
        invalidStartTime: this.strategyForm.invalidStartTime,
        invalidEndTime: this.strategyForm.invalidEndTime,
        invalidDelayCall: this.strategyForm.invalidDelayCall,
        // 重拨设置
        interval: this.strategyForm.interval,
        maxCount: this.strategyForm.maxCount,
        // roundId 保存时使用当前节点的原始 roundId，而不是 strategyForm.roundId（strategyForm.roundId 只用于显示子节点的ID）
        roundId: node.data && node.data.roundId ? node.data.roundId : this.strategyForm.roundId,
        // 号码打散
        sameNumberNotSimultaneous: this.strategyForm.sameNumberNotSimultaneous,
        // 参数配置 - 使用当前节点的参数配置
        paramsList:
          this.selectedNode.data && this.selectedNode.data.paramsList
            ? this.selectedNode.data.paramsList.map((param) => ({
              paramKey: param.paramKey,
              name: param.name, // 保存name字段
              list: [...param.list],
              showLabel: param.showLabel,
              valueLabel: param.valueLabel,
            }))
            : this.paramsList.map((param) => ({
              paramKey: param.paramKey,
              name: param.name, // 保存name字段
              list: [...param.list],
              showLabel: false,
              valueLabel: [],
            })),
        // 轮次信息
        index: this.currentRound,
        // 更新时间戳
        updateTime: new Date().getTime(),
      };
      // 保存到节点的data字段
      node.data = nodeData;
      // 只显示这4个关键字段：
      // 1. luna标签 - 统一处理数组格式，优化显示
      const strategyId = this.currentStrategyId || this.id;
      if (strategyId) {
        if (this.strategyForm.roundId) {
          details.push({
            key: "id",
            value: this.strategyForm.roundId
          })
        };
      }
      if (this.strategyForm.lunaLabel && this.strategyForm.lunaLabel.length > 0) {
        const labelNames = this.strategyForm.lunaLabel.map(label => {
          const labelItem = this.labelList.find(item => item.label === label);
          return labelItem ? labelItem.name : label;
        });
        // 如果标签过多，只显示前2个，其余用省略号
        let displayValue, fullValue;
        if (labelNames.length > 2) {
          displayValue = labelNames.slice(0, 2).join(', ') + ` 等${labelNames.length}个`;
          fullValue = labelNames.join(', ');
        } else {
          displayValue = labelNames.join(', ');
          fullValue = displayValue;
        }
        // 如果文本过长，使用更短的省略号
        if (displayValue.length > 15) {
          displayValue = displayValue.substring(0, 15) + '...';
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
      // 显示机器人名称（如果有的话）
      if (this.strategyForm.robotName) {
        const methodItem = this.robotList.find(
          (item) => item.id === this.strategyForm.robotName
        );
        details.push({
          key: "机器人名称",
          value: methodItem ? methodItem.name : this.strategyForm.method,
        });
      }
      
      // 显示话术名称（IVR方式且有话术时）
      if (this.strategyForm.method === 'ivr' && this.strategyForm.ivrTmplId) {
        const methodItem = this.ivrList.find(
          (item) => item.id === this.strategyForm.ivrTmplId
        );
        details.push({
          key: "话术名称",
          value: methodItem ? methodItem.name : this.strategyForm.method,
        });
      }
      // 显示 whatsapp 话术（whatapps 方式且有话术时）
      if (this.strategyForm.method === 'whatapps' && this.strategyForm.waba) {
        details.push({
          key: "话术",
          value: this.strategyForm.waba.templateName || '',
        });
      }
      // 机器人方式不显示话术（因为不需要话术）
      // 4. 参数配置 - 使用当前节点的参数配置，优化显示
      if (this.selectedNode.data && this.selectedNode.data.paramsList) {
        this.selectedNode.data.paramsList.forEach((param) => {
          if (param.showLabel && param.valueLabel) {
            const values = Array.isArray(param.valueLabel) ? param.valueLabel : [param.valueLabel];
            // 如果参数值过多，只显示前2个，其余用省略号
            let displayValue, fullValue;
            if (values.length > 2) {
              displayValue = values.slice(0, 2).join(', ') + ` 等${values.length}个`;
              fullValue = values.join(', ');
            } else {
              displayValue = values.join(', ');
              fullValue = displayValue;
            }
            details.push({ key: param.paramKey, value: displayValue, fullValue: fullValue });
          }
        });
      } else {
        // 如果没有节点参数配置，使用全局参数配置
        this.paramsList.forEach((param) => {
          if (param.showLabel && param.valueLabel) {
            const values = Array.isArray(param.valueLabel) ? param.valueLabel : [param.valueLabel];
            // 如果参数值过多，只显示前2个，其余用省略号
            let displayValue, fullValue;
            if (values.length > 2) {
              displayValue = values.slice(0, 2).join(', ') + ` 等${values.length}个`;
              fullValue = values.join(', ');
            } else {
              displayValue = values.join(', ');
              fullValue = displayValue;
            }
            details.push({ key: param.paramKey, value: displayValue, fullValue: fullValue });
          }
        });
      }
      // 更新节点详情
      node.details = details;
      // 动态调整节点高度
      this.updateNodeSize(node);
      // 强制更新Vue响应式数据
      this.$forceUpdate();
      // 同步到 Vue Flow
      this.$nextTick(() => {
        this.syncToVueFlow();
      });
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
          name: param.name, // 保存name字段
          list: [...param.list],
          showLabel: false,
          valueLabel: [],
        }));
      }
      // 更新节点的参数配置
      this.selectedNode.data.paramsList[paramIndex].showLabel = checked;
      // 如果取消选中，清空值
      if (!checked) {
        this.selectedNode.data.paramsList[paramIndex].valueLabel = ''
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
          name: param.name, // 保存name字段
          list: [...param.list],
          showLabel: false,
          valueLabel: [],
        }));
      }
      // 更新节点的参数配置
      this.selectedNode.data.paramsList[paramIndex].valueLabel = value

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
    // 动态调整节点尺寸（Vue Flow 会自动处理，保留此方法以维持兼容性）
    updateNodeSize(node) {
      const baseHeight = 40;
      const lineHeight = 25;
      const padding = 20;
      const contentHeight = node.details.length * lineHeight;
      const newHeight = Math.max(120, baseHeight + contentHeight + padding);
      node.height = newHeight;
    },
    // 计算节点的point指向
    calculateNodePoint(parentNode, currentRound, targetNodeIdentities = []) {
      // 第一轮默认为ALL
      if (currentRound === 1) {
        return 'ALL';
      }
      // 其他轮次：从哪个节点添加出来的，就指向哪个节点
      let point = parentNode.identity;
      // 如果有红线连接，在point后面加上所有目标节点的identity（去重）
      if (targetNodeIdentities && targetNodeIdentities.length > 0) {
        const uniqueIdentities = [...new Set(targetNodeIdentities)];
        point = `${parentNode.identity},${uniqueIdentities.join(',')}`;
      }
      return point;
    },
    // 计算回显时的point指向
    calculatePointForDisplay(index, roundsData) {
      // 第一轮默认为ALL
      if (index === 0) {
        return 'ALL';
      }
      // 其他轮次：从后端数据中获取point，如果没有则计算默认值
      const currentRoundData = roundsData[index];
      if (currentRoundData && currentRoundData.point) {
        return currentRoundData.point;
      }
      // 如果没有point数据，需要找到父节点
      // 根据轮次关系，找到上一轮节点作为父节点
      const parentRoundData = roundsData.find(index => index.index === currentRoundData.index - 1);
      if (parentRoundData && parentRoundData.identity) {
        return parentRoundData.identity;
      }
      // 如果找不到父节点，使用第一轮的identity作为默认值
      const firstRoundData = roundsData.find(index => index.index === 1);
      return firstRoundData ? firstRoundData.identity : 'ALL';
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
          this.strategyForm.lunaLabel = Array.isArray(nodeData.lunaLabel) ? nodeData.lunaLabel : [nodeData.lunaLabel];
        } else {
          this.strategyForm.lunaLabel = [];
        }
        // 恢复触达方式配置
        this.strategyForm.phoneType = nodeData.phoneType || "";
        this.strategyForm.method = nodeData.method || "";
        this.strategyForm.robotName = nodeData.robotName || "";
        this.strategyForm.ivrTmplId = nodeData.ivrTmplId || "";
        this.strategyForm.waba = nodeData.waba || null; // 恢复 whatsapp 话术对象
        this.strategyForm.dispose = nodeData.dispose || "NONE";
        // 恢复触达时间配置
        this.strategyForm.timeType = nodeData.timeType || "";
        this.strategyForm.startTime = nodeData.startTime || "";
        // 轮次ID显示逻辑：如果有子节点，显示第一个子节点的roundDataId（每一轮次的id）；否则显示当前节点的roundDataId
        // 注意：这个id只用于前端显示，不参与接口交互
        if (node.children && node.children.length > 0) {
          const firstChildId = node.children[0];
          const firstChildNode = this.nodes.find(n => n.id === firstChildId);
          if (firstChildNode && firstChildNode.data && firstChildNode.data.roundDataId) {
            this.strategyForm.roundId = firstChildNode.data.roundDataId;
          } else {
            this.strategyForm.roundId = nodeData.roundDataId || "";
          }
        } else {
          this.strategyForm.roundId = nodeData.roundDataId || "";
        }
        this.strategyForm.endTime = nodeData.endTime || "";
        // 恢复重拨设置
        this.strategyForm.interval = nodeData.interval || null;
        this.strategyForm.maxCount = nodeData.maxCount || null;
        // 恢复号码打散
        this.strategyForm.sameNumberNotSimultaneous =
          nodeData.sameNumberNotSimultaneous || false;
        // 更新当前轮次
        if (nodeData.index) {
          this.currentRound = nodeData.index;
        }
      } else {
        // 如果节点没有保存的数据，重置配置
        this.strategyForm.lunaLabel = [];
        this.strategyForm.phoneType = "";
        this.strategyForm.method = "";
        this.strategyForm.robotName = "";
        this.strategyForm.ivrTmplId = "";
        this.strategyForm.dispose = "NONE";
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
      // 保存历史记录
      this.saveHistory();
      
      // 找到父节点
      const parentNode = this.findParentNode(node);
      
      // 计算新节点位置（与同级节点水平排列，避免重叠）
      const siblings = parentNode && parentNode.children ? 
        this.nodes.filter(n => parentNode.children.includes(n.id)) : 
        [node];
      
      const rightmostSibling = siblings.reduce((max, n) => 
        n.x > max.x ? n : max
      , siblings[0]);
      
      const newNode = {
        ...node,
        id: Date.now(),
        x: rightmostSibling.x + 350, // 在最右侧添加，使用固定间距
        y: node.y, // 保持相同的Y坐标
        index: node.index, // 保持相同轮次
        children: [], // 复制节点时清空子节点
        identity: generateRandomHexString(), // 为复制的节点生成新的唯一标识
        point: parentNode ? this.calculateNodePoint(parentNode, node.index) : node.point, // 使用新的point计算逻辑（普通连接）
        data: node.data
          ? {
            ...node.data,
            // 深拷贝参数配置避免引用问题
            paramsList: node.data.paramsList
              ? node.data.paramsList.map((param) => ({
                paramKey: param.paramKey,
                name: param.name, // 保存name字段
                list: [...param.list],
                showLabel: param.showLabel,
                valueLabel: param.valueLabel,
              }))
              : [],
            // 更新轮次信息
            index: node.index,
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
            ivrTmplId: "",
            timeType: this.strategyForm.timeType || "",
            startTime: "",
            endTime: "",
            paramsList: this.paramsList.map((param) => ({
              paramKey: param.paramKey,
              name: param.name, // 保存name字段
              list: [...param.list],
              showLabel: false,
              valueLabel: node.index > 1 ? [] : "",
            })),
            index: node.index,
            updateTime: new Date().getTime(),
          },
      };
      this.nodes.push(newNode);
      // 找到父节点并建立连接
      if (parentNode) {
        if (!parentNode.children) {
          parentNode.children = [];
        }
        parentNode.children.push(newNode.id);
      }
      // 自动选中复制的节点
      this.selectedNodeId = newNode.id;
      this.currentRound = newNode.index;
      // 同步节点数据到左侧配置
      this.syncNodeToLeftConfig();
      
      // 同步到 Vue Flow
      this.$nextTick(() => {
        this.syncToVueFlow();
      });
      
      this.$message.success("节点复制成功");
    },
    findParentNode(node) {
      // 查找包含该节点作为子节点的父节点
      return this.nodes.find(
        (parent) => parent.children && parent.children.includes(node.id)
      );
    },
    // 处理键盘事件（Delete/Backspace键）- 已移至keyboardHandlers.js
    handleKeyDown(event) {
      this.keyboardHandler.handleKeyDown(event);
    },

    deleteNode(node, skipConfirm = false) {
      if (this.nodes.length === 1) return this.$message.warning("至少保留一个轮次")
      
      // 如果 skipConfirm 为 true，跳过确认弹框（简化版已经确认过了）
      const deleteAction = () => {
        // 设置删除标志，允许Vue Flow删除节点
        this.isDeletingNode = true;
        
        // 保存历史记录
        this.saveHistory();
        
        // 1. 从父节点的children中移除该节点
        const parentNode = this.findParentNode(node);
        if (parentNode && parentNode.children) {
          const childIndex = parentNode.children.indexOf(node.id);
          if (childIndex > -1) {
            parentNode.children.splice(childIndex, 1);
          }
        }
        
        // 2. 删除所有连接到该节点的线条
        // 2.1 删除普通父子连接（从其他节点的children中移除该节点）
        this.nodes.forEach(n => {
          if (n.children && n.children.includes(node.id)) {
            const index = n.children.indexOf(node.id);
            n.children.splice(index, 1);
          }
        });
        
        // 2.2 获取被删除节点的所有子节点（需要清空它们的point字段，因为没有连接线了）
        const deletedNodeChildren = node.children ? [...node.children] : [];
        const deletedIdentity = node.identity;
        
        // 2.3 删除自定义连接（红线）- 删除所有以该节点为源或目标的连接
        this.customConnections = this.customConnections.filter(conn =>
          conn.from !== node.id && conn.to !== node.id
        );
        
        // 2.4 不再自动连接上一轮，让用户自己决定连接关系
        // 删除节点后，子节点需要用户手动连接
        
        // 2.5 更新所有节点的point字段，移除对已删除节点的引用
        // 被删除节点的子节点：重新计算point字段（指向父节点，而不是'ALL'）
        deletedNodeChildren.forEach(childId => {
          const childNode = this.nodes.find(n => n.id === childId);
          if (childNode && childNode.index > 1) {
            // 找到新的父节点（前一个轮次）
            const parentNode = this.nodes.find(n => n.index === childNode.index - 1);
            if (parentNode) {
              // 重新计算point，指向新的父节点
              childNode.point = this.calculateNodePoint(parentNode, childNode.index);
            } else {
              // 如果找不到父节点，设置为第一轮的identity（而不是'ALL'）
              const firstRoundNode = this.nodes.find(n => n.index === 1);
              if (firstRoundNode) {
                childNode.point = firstRoundNode.identity;
              }
            }
            if (childNode.data) {
              childNode.data.point = childNode.point;
            }
          }
        });
        
        // 2.6 更新其他节点的point字段，移除对已删除节点的引用
        this.nodes.forEach(n => {
          // 跳过被删除节点的子节点，已经在上面处理了
          if (deletedNodeChildren.includes(n.id)) {
            return;
          }
          
          let pointUpdated = false;
          
          if (n.point && n.point.includes(deletedIdentity)) {
            // 如果point字段包含被删除节点的identity，需要清理
            const pointParts = n.point.split(',');
            const filteredParts = pointParts.filter(part => part !== deletedIdentity);
            
            // 如果所有引用都被删除，重新计算point（指向父节点）
            if (filteredParts.length === 0) {
              if (n.index > 1) {
                // 找到父节点（前一个轮次）
                const parentNode = this.nodes.find(parent => parent.index === n.index - 1);
                if (parentNode) {
                  n.point = this.calculateNodePoint(parentNode, n.index);
                } else {
                  // 如果找不到父节点，设置为第一轮的identity
                  const firstRoundNode = this.nodes.find(first => first.index === 1);
                  if (firstRoundNode) {
                    n.point = firstRoundNode.identity;
                  }
                }
              } else {
                // 第一轮保持为'ALL'
                n.point = 'ALL';
              }
            } else {
              // 保留剩余的引用
              n.point = filteredParts.join(',');
            }
            
            pointUpdated = true;
          }
          
          // 同时更新data中的point
          if (pointUpdated && n.data) {
            n.data.point = n.point;
          }
        });
        
        // 3. 删除节点本身
        const nodeIndex = this.nodes.findIndex((n) => n.id === node.id);
        if (nodeIndex > -1) {
          this.nodes.splice(nodeIndex, 1);
        }
        
        // 4. 如果删除的是当前选中的节点，清除选中状态
        if (this.selectedNodeId === node.id) {
          // 选中第一个节点（如果存在）
          if (this.nodes.length > 0) {
            this.selectedNodeId = this.nodes[0].id;
            this.currentRound = this.nodes[0].index;
            this.syncNodeToLeftConfig();
          } else {
            this.selectedNodeId = null;
          }
        }
        
        // 同步到 Vue Flow 视图
        this.$nextTick(() => {
          this.syncToVueFlow();
          // 重置删除标志
          this.isDeletingNode = false;
          // 不显示红色边框，只在校验时不显示错误
          this.validateAllNodesConnection(false);
        });
        this.$message.success("节点删除成功");
      };
      
      // 如果 skipConfirm 为 true，直接执行删除操作；否则显示确认弹框
      if (skipConfirm) {
        deleteAction();
      } else {
        this.$confirm(`确定要删除这个节点吗？`, "提示", {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          type: "warning",
        }).then(() => {
          deleteAction();
        }).catch(() => {
          // 用户取消删除，重置删除标志
          this.isDeletingNode = false;
        });
      }
    },

    // 递归获取所有子节点
    getAllChildNodes(node) {
      const result = [node]; // 包含当前节点
      if (node.children && node.children.length > 0) {
        node.children.forEach(childId => {
          const childNode = this.nodes.find(n => n.id === childId);
          if (childNode) {
            // 递归获取子节点的子节点
            result.push(...this.getAllChildNodes(childNode));
          }
        });
      }
      return result;
    },
    
    /**
     * 智能计算新节点位置，避免与现有节点重叠
     * @param {Object} parentNode - 父节点
     * @returns {Object} { x, y } 新节点的位置
     */
    calculateNewNodePosition(parentNode) {
      const horizontalSpacing = 350; // 同级节点水平间距
      const verticalSpacing = 250;   // 垂直间距
      
      // 获取父节点已有的子节点
      const siblings = parentNode.children ? 
        this.nodes.filter(n => parentNode.children.includes(n.id)) : 
        [];
      
      if (siblings.length === 0) {
        // 第一个子节点：放在父节点正下方
        return {
          x: parentNode.x,
          y: parentNode.y + verticalSpacing
        };
      } else {
        // 已有子节点时：在最右侧添加新节点，不移动已有节点位置
        // 找到最右侧的子节点
        const rightmostSibling = siblings.reduce((max, node) => 
          node.x > max.x ? node : max
        , siblings[0]);
        
        // 计算新节点位置：在最右侧节点右侧添加
        return {
          x: rightmostSibling.x + horizontalSpacing,
          y: parentNode.y + verticalSpacing
        };
      }
    },
    addChildNode(parentNode) {
      this.strategyForm.roundId = null
      
      // 获取第一轮节点的时间配置（用于新增轮次时继承）
      const firstRoundNode = this.nodes.find(n => n.index === 1);
      const firstRoundTimeType = firstRoundNode?.data?.timeType || this.strategyForm.timeType;
      
      if (firstRoundTimeType === 'interval_f') return this.$message.warning('间隔时间目前只支持一轮')
      // 如果按钮被禁用，不执行任何操作
      if (!this.canAddNewRound) {
        // 根据不同的校验失败原因显示不同的提示
        if (!this.strategyForm.lunaLabel || (Array.isArray(this.strategyForm.lunaLabel) && this.strategyForm.lunaLabel.length === 0)) {
          this.$message.error("请先选择Luna标签");
        } else if (!this.strategyForm.method) {
          this.$message.error("请先填写触达方式");
        } else if (!firstRoundTimeType) {
          this.$message.error("请先填写触达时间类型");
        } else if (!this.strategyForm.startTime || !this.strategyForm.endTime) {
          this.$message.error("请先填写开始时间和结束时间");
        } else if (firstRoundTimeType === "interval") {
          this.$message.error("间隔时间类型只能有一轮，无法新增轮次");
        }
        return;
      }
      const newId = Date.now();
      
      // 智能计算新节点位置，避免与现有节点重叠
      const newPosition = this.calculateNewNodePosition(parentNode);
      
      const newNode = {
        id: newId,
        x: newPosition.x,
        y: newPosition.y,
        width: 300, // 增加宽度以容纳更多内容
        height: 120, // 默认高度
        index: parentNode.index + 1, // 子节点轮次+1
        details: [], // 新增轮次时为空，不预填充任何信息
        children: [],
        identity: generateRandomHexString(), // 为新节点生成唯一标识
        point: this.calculateNodePoint(parentNode, parentNode.index + 1), // 计算节点的point指向（普通连接）
        data: {
          // 从上一轮复制配置（除了时间相关字段）
          // 复制用户群体配置
          lunaLabel: parentNode.data?.lunaLabel ? [...parentNode.data.lunaLabel] : [],
          // 复制触达方式配置
          phoneType: parentNode.data?.phoneType || "",
          method: parentNode.data?.method || "",
          robotName: parentNode.data?.robotName || "",
          ivrTmplId: parentNode.data?.ivrTmplId || "",
          waba: parentNode.data?.waba ? JSON.parse(JSON.stringify(parentNode.data.waba)) : null, // 深拷贝 whatsapp 话术对象
          dispose: parentNode.data?.dispose || "NONE",
          // 复制参数配置
          paramsList: parentNode.data?.paramsList ? parentNode.data.paramsList.map((param) => ({
            paramKey: param.paramKey,
            name: param.name,
            list: [...param.list],
            showLabel: param.showLabel || false,
            valueLabel: param.valueLabel ? [...param.valueLabel] : [],
          })) : this.paramsList.map((param) => ({
            paramKey: param.paramKey,
            name: param.name,
            list: [...param.list],
            showLabel: false,
            valueLabel: [],
          })),
          // 时间相关配置：从第一轮继承时间类型，但时间值需要用户单独配置
          timeType: firstRoundTimeType, // 时间类型从第一轮继承，确保一致性
          startTime: "", // 新增轮次时间需要用户单独配置
          endTime: "", // 新增轮次时间需要用户单独配置
          invalidStartTime: "", // 有效时段开始时间需要单独配置
          invalidEndTime: "", // 有效时段结束时间需要单独配置
          invalidDelayCall: parentNode.data?.invalidDelayCall || false, // 复制有效时间延迟设置
          // 策略级配置（间隔时间和号码打散）
          interval: this.strategyForm.interval || null,
          maxCount: this.strategyForm.maxCount || null,
          sameNumberNotSimultaneous:
            this.strategyForm.sameNumberNotSimultaneous || false,
          index: parentNode.index + 1,
          updateTime: new Date().getTime(),
        },
      };
      // 保存历史记录
      this.saveHistory();
      
      this.nodes.push(newNode);
      if (!parentNode.children) {
        parentNode.children = [];
      }
      parentNode.children.push(newId);
      // 自动选中新创建的节点
      this.selectedNodeId = newId;
      this.currentRound = newNode.index;
      // 从上一轮复制配置到左侧配置面板（除了时间相关字段）
      this.copyConfigFromPreviousRound(parentNode);
      
      // 更新节点详情显示（初始化details）
      this.$nextTick(() => {
        this.updateSelectedNodeDetails();
        // 同步到 Vue Flow
        this.syncToVueFlow();
      });
      
      this.$message.success("子节点添加成功");
    },
    saveStrategy(type) {
      // 防止重复提交
      if (this.loading) {
        return;
      }
      if (type === 'confirm') {
        if (!this.strategyForm.name) {
          this.$message.error("请输入策略名称");
          return;
        }
        if (this.isAdmin && !this.strategyForm.line) {
          this.$message.error("请选择线路");
          return;
        }
        
        // 校验所有节点是否有连接（与复杂版一致）
        this.validateAllNodesConnection(true);
        
        // 检查是否有节点没有连接
        const nodesWithoutConnection = this.nodes.filter(node => 
          node.index !== 1 && !this.checkNodeHasConnection(node)
        );
        if (nodesWithoutConnection.length > 0) {
          this.$message.error("存在未连接的节点，请确保所有节点都有连接线");
          this.loading = false;
          return;
        }
        
        // 校验时间间隔（与复杂版一致）
        const hasTimeIntervalError = this.checkRoundIntervalTime();
        if (hasTimeIntervalError) {
          // 收集所有时间间隔错误信息
          const errorMessages = [];
          Object.keys(this.nodeValidationErrors).forEach(nodeId => {
            const error = this.nodeValidationErrors[nodeId];
            if (error && error.hasError && error.message) {
              // 避免重复的错误信息
              if (!errorMessages.includes(error.message)) {
                errorMessages.push(error.message);
              }
            }
          });
          
          if (errorMessages.length > 0) {
            this.$message.error(`时间间隔校验错误：\n${errorMessages.join('\n')}`);
          } else {
            this.$message.error("存在时间间隔校验错误，请检查节点配置");
          }
          this.loading = false;
          return;
        }
        
        // 校验是否有重复的轮次配置（与复杂版一致）
        const hasDuplicateRounds = this.checkDuplicateRounds();
        if (hasDuplicateRounds) {
          this.$message.error("存在重复的轮次配置，请检查节点配置");
          this.loading = false;
          return;
        }
        
        // 校验每个节点的必填字段
        const nodesWithMissingFields = this.validateNodesRequiredFields();
        if (nodesWithMissingFields.length > 0) {
          const errorMessages = nodesWithMissingFields.map(node => 
            `第${node.index}轮：${node.missingFields.join('、')}`
          );
          this.$message.error(`以下轮次缺少必填字段：\n${errorMessages.join('\n')}`);
          this.loading = false;
          return;
        }
      }
      // 开始提交，设置loading状态
      this.loading = true;
      const strategyId = this.currentStrategyId || this.id;
      
      // 使用转换函数生成后端格式数据
      const data = convertToBackendFormat(
        this.vueFlowNodes.filter(n => n.id !== 'start-node'),
        this.strategyForm,
        strategyId
      );
      // 编辑模式下添加策略ID
      if (this.type === 'edit' && strategyId) {
        data.callStrategyId = strategyId;
      }
      
      let apiCall
      if (this.submitDraftCount > 0 && type === 'confirm') {
        apiCall = editStratery(data)
      } else {
        apiCall = type === 'confirm' ? this.type === 'edit' ? editStratery(data) : addStratery(data) : addStrateryDraft(data);
      }
      apiCall.then((res) => {
        if (res.code == 200 && type === 'confirm') {
          this.$message.success(this.type === 'edit' ? "策略更新成功" : "策略保存成功");
          this.$emit("getList")
          this.handleClose('confirm')
        }
        // 已经提交过草稿
        if (res.code == 200 && type === 'draft') {
          this.submitDraftCount++
          this.currentStrategyId = res.data
        }
      }).finally(() => {
        this.loading = false
      })

    },

    // 清理point字段，去除重复的identity和无效字符
    cleanPointField(point) {
      if (!point || typeof point !== 'string') {
        return point;
      }
      // 去除末尾的无效字符（如 \"}"）
      let cleanPoint = point.replace(/\\?"\}$/, '');
      // 按逗号分割并去重
      const parts = cleanPoint.split(',');
      const uniqueParts = [...new Set(parts)];
      // 重新组合
      return uniqueParts.join(',');
    },

    // 检查相邻轮次间隔时间是否大于5分钟
    // 基于父子关系检查：父节点的结束时间必须比子节点的开始时间早至少5分钟
    checkRoundIntervalTime() {
      if (this.nodes.length <= 1) {
        // 只有一个轮次，清除所有错误状态
        this.clearAllNodeValidationErrors();
        this.lastIntervalErrorShown = false; // 重置提示标志
        this.syncToVueFlow();
        return false; // 只有一个轮次，不存在间隔问题
      }

      let hasError = false;
      let firstErrorFound = false; // 标记是否找到第一个错误（用于显示提示）

      // 遍历所有节点，检查父子关系的时间间隔
      this.nodes.forEach(parentNode => {
        // 检查该节点的所有子节点
        if (parentNode.children && parentNode.children.length > 0) {
          parentNode.children.forEach(childId => {
            const childNode = this.nodes.find(n => n.id === childId);
            
            if (!childNode || !parentNode.data || !childNode.data) {
              return;
            }

            // 只检查固定时间类型的轮次
            if (parentNode.data.timeType === 'fixed' && childNode.data.timeType === 'fixed') {
              const parentEndTime = parentNode.data.endTime;
              const childStartTime = childNode.data.startTime;

              if (parentEndTime && childStartTime) {
                // 计算时间间隔（分钟）
                const parentEnd = new Date(`2000-01-01 ${parentEndTime}`);
                const childStart = new Date(`2000-01-01 ${childStartTime}`);

                // 计算间隔分钟数
                const intervalMinutes = ((childStart - parentEnd) / (1000 * 60)).toFixed(0);

                // 如果间隔小于5分钟，标记错误
                if (+intervalMinutes < 5) {
                  // 计算实际间隔（分钟和秒）
                  const actualIntervalSeconds = (childStart - parentEnd) / 1000;
                  const actualMinutes = Math.floor(actualIntervalSeconds / 60);
                  const actualSeconds = Math.floor(actualIntervalSeconds % 60);
                  const intervalText = actualMinutes > 0 
                    ? `${actualMinutes}分${actualSeconds}秒` 
                    : `${actualSeconds}秒`;
                  
                  const errorMessage = `第${parentNode.index}轮结束时间(${parentEndTime})与第${childNode.index}轮开始时间(${childStartTime})间隔为${intervalText}，必须大于等于5分钟`;
                  
                  // 标记父节点和子节点都有问题
                  this.showNodeValidationError(
                    parentNode.id, 
                    errorMessage
                  );
                  this.showNodeValidationError(
                    childNode.id, 
                    errorMessage
                  );
                  hasError = true;
                  
                  // 只在第一次检测到错误时显示 message 提示（避免重复提示）
                  if (!firstErrorFound && !this.lastIntervalErrorShown) {
                    this.$message.warning('相邻轮次之间时间间隔需大于或等于五分钟');
                    this.lastIntervalErrorShown = true;
                    firstErrorFound = true;
                  }
                }
              }
            }
          });
        }
      });

      // 如果没有错误，清除所有错误状态并重置提示标志
      if (!hasError) {
        this.clearAllNodeValidationErrors();
        this.lastIntervalErrorShown = false; // 重置提示标志
        this.syncToVueFlow();
      }

      return hasError;
    },

    // 检查是否有重复的轮次配置
    checkDuplicateRounds() {
      if (this.nodes.length <= 1) {
        return false; // 只有一个轮次，不存在重复
      }
      // 提取所有轮次的关键配置信息进行比较
      const roundConfigs = this.nodes.map(node => {
        if (!node.data) return null;
        const config = {
          // luna标签
          lunaLabel: Array.isArray(node.data.lunaLabel) ?
            node.data.lunaLabel.sort().join(',') :
            (node.data.lunaLabel || ''),
          // 触达电话
          phoneType: node.data.phoneType || '',
          // 触达方式
          method: node.data.method || '',
          // 机器人名称
          robotName: node.data.robotName || '',
          ivrTmplId: node.data.ivrTmplId || '',
          // whatsapp 话术
          waba: node.data.waba ? JSON.stringify(node.data.waba) : '',
          // 开始时间
          startTime: node.data.startTime || '',
          // 结束时间
          endTime: node.data.endTime || '',
          // 重拨间隔
          interval: node.data.interval || '',
          // 最大重拨数
          maxCount: node.data.maxCount || '',
          // 参数设置 - 将参数配置转换为字符串进行比较
          paramsConfig: this.getParamsConfigString(node.data.paramsList || [])
        };
        return config;
      }).filter(config => config !== null);
      // 检查是否有重复的配置
      for (let i = 0; i < roundConfigs.length; i++) {
        for (let j = i + 1; j < roundConfigs.length; j++) {
          if (this.isConfigEqual(roundConfigs[i], roundConfigs[j])) {
            return true;
          }
        }
      }
      return false;
    },

    // 比较两个配置是否相同
    isConfigEqual(config1, config2) {
      return config1.lunaLabel ===  config2.lunaLabel &&
        config1.phoneType === config2.phoneType &&
        config1.method === config2.method &&
        config1.robotName === config2.robotName &&
        config1.ivrTmplId === config2.ivrTmplId &&
        config1.waba === config2.waba &&
        config1.startTime === config2.startTime &&
        config1.endTime === config2.endTime &&
        config1.interval === config2.interval &&
        config1.maxCount === config2.maxCount &&
        config1.paramsConfig === config2.paramsConfig;
    },

    // 将参数配置转换为字符串用于比较
    getParamsConfigString(paramsList) {
      if (!paramsList || paramsList.length === 0) {
        return '';
      }
      // 只比较已启用的参数配置
      const enabledParams = paramsList
        .filter(param => param.showLabel && param.valueLabel &&
          (Array.isArray(param.valueLabel) ? param.valueLabel.length > 0 : param.valueLabel))
        .map(param => {
          const values = Array.isArray(param.valueLabel) ?
            param.valueLabel.sort().join(',') :
            param.valueLabel;
          return `${param.paramKey}:${values}`;
        })
        .sort()
        .join('|');
      return enabledParams;
    },

    // 校验节点的必填字段（与复杂版一致）
    validateNodesRequiredFields() {
      const nodesWithMissingFields = [];
      
      this.nodes.forEach(node => {
        if (!node.data) {
          nodesWithMissingFields.push({
            index: node.index,
            missingFields: ['节点数据缺失']
          });
          return;
        }
        
        const missingFields = [];
        
        // 校验 luna标签
        // Round 1 允许 'ALL'，其他轮次如果只有 'ALL' 且策略类型已选择，则报错
        if (node.index === 1) {
          // Round 1 必须要有 lunaLabel，如果没有或为空数组，则报错
          // 但允许 'ALL'（这是 Round 1 的默认值）
          // 如果 node.data 不存在或是数组，需要初始化
          if (!node.data || Array.isArray(node.data)) {
            if (this.strategyForm.type) {
              missingFields.push('luna标签');
            }
          } else if (!node.data.lunaLabel || 
              (Array.isArray(node.data.lunaLabel) && node.data.lunaLabel.length === 0)) {
            if (this.strategyForm.type) {
              missingFields.push('luna标签');
            }
          }
          // Round 1 允许 'ALL'，不报错（无论策略类型是否已选择）
        } else {
          // 其他轮次：不能为空
          if (!node.data.lunaLabel || 
              (Array.isArray(node.data.lunaLabel) && node.data.lunaLabel.length === 0)) {
            if (this.strategyForm.type) {
              missingFields.push('luna标签');
            }
          }
          // Round 2+ 允许选择 'ALL'，不再限制
        }
        
        // 校验 触达方式
        if (!node.data.method) {
          missingFields.push('触达方式');
        }
        
        // 校验 机器人名称（robot 或 ivr 方式需要）
        if ((node.data.method === 'robot' || node.data.method === 'ivr') && !node.data.robotName) {
          missingFields.push('机器人名称');
        }
        
        // 校验 IVR 话术（ivr 方式需要）
        if (node.data.method === 'ivr' && !node.data.ivrTmplId) {
          missingFields.push('IVR话术');
        }
        
        // 校验 WhatsApp 话术（whatapps 方式需要）
        if (node.data.method === 'whatapps' && !node.data.waba) {
          missingFields.push('WhatsApp话术');
        }
        
        // 校验 开始时间（固定时间类型需要）
        if (this.strategyForm.timeType === 'fixed' && !node.data.startTime) {
          missingFields.push('开始时间');
        }
        
        // 校验 结束时间（固定时间类型需要）
        if (this.strategyForm.timeType === 'fixed' && !node.data.endTime) {
          missingFields.push('结束时间');
        }
        
        // 校验 开始时间不能大于结束时间
        if (this.strategyForm.timeType === 'fixed' && 
            node.data.startTime && 
            node.data.endTime && 
            node.data.startTime > node.data.endTime) {
          missingFields.push('开始时间不能大于结束时间');
        }
        
        if (missingFields.length > 0) {
          nodesWithMissingFields.push({
            index: node.index,
            missingFields
          });
        }
      });
      
      return nodesWithMissingFields;
    },

    // 根据策略详情数据渲染页面
    async renderStrategyDetails(strategyData) {
      console.log(strategyData.startTime, 'strategyData.startTime');
      
      // 设置策略基本信息
      this.strategyForm = {
        name: strategyData.callStrategyName || '',
        line: strategyData.line || '',
        type: strategyData.functionType || '', // 策略类型
        lunaLabel: ['ALL'],
        repaymentStatus: '',
        paramsList: [],
        phoneType: '',
        roundId: strategyData.rounds[0] ? strategyData.rounds[0].roundId : undefined,
        projectName: strategyData.authId || '',
        startTimeList: 'null',
        method: '',
        robotName: '',
        ivrTmplId: '',
        waba: (strategyData.method === 'whatapps' && strategyData.language && strategyData.templateName && strategyData.templateContent) ? {
          language: strategyData.language,
          templateName: strategyData.templateName,
          templateType: strategyData.templateType,
          templateContent: strategyData.templateContent
        } : null,
        dispose: 'NONE', // 是否识别语音信箱，默认NONE
        timeType: strategyData.timeType || '', // 时间类型
        // 对于间隔时间类型，startTime是间隔分钟数，存储在轮次数据中
        // 对于固定时间类型，startTime是时间值（HH:mm:ss格式），可能存储在策略级别或轮次数据中
        startTime: strategyData.timeType === 'interval_f' && strategyData.rounds && strategyData.rounds.length > 0
          ? (strategyData.rounds[0].startTime || '')
          : (strategyData.startTime || ''),
        endTime: strategyData.timeType === 'fixed' ? (strategyData.endTime || '') : '',
        interval: strategyData.replayInterval || '', // 重拨间隔
        maxCount: strategyData.maxReplayNumber || '', // 最大重拨次数
        sameNumberNotSimultaneous: strategyData.callInterval,
        invalidDelayCall: strategyData.invalidDelayCall,
        invalidStartTime: strategyData.invalidStartTime,
        invalidEndTime: strategyData.invalidEndTime,
      };
      console.log(this.strategyForm);
      
      this.getDefaultLine()
      Promise.all([
        this.strategyForm.type ? this.getLunaLabel() : false,
        this.strategyForm.projectName ? this.getRobotList() : false, 
        this.strategyForm.projectName ? this.getivrList() : false,
        this.strategyForm.projectName ? this.getWabaList() : false]).then(res => {
        this.updateSelectedNodeDetails()
        // 清空现有节点
        this.nodes = [];
        this.checkOverflow()
        // 根据轮次数据创建节点
        if (strategyData.rounds && strategyData.rounds.length > 0) {
          // 检查是否需要自动布局（只有在真正没有位置信息时才使用）
          const needsAutoLayout = this.checkNeedsAutoLayout(strategyData.rounds);
          
          strategyData.rounds.forEach((roundData, index) => {
            const nodeId = 13244 + index; // 生成唯一ID
            
            // 解析位置信息
            let parsedPosition = null;
            try {
              if (roundData.position) {
                parsedPosition = JSON.parse(roundData.position);
              }
            } catch (e) {
              console.warn('Failed to parse position data:', e);
            }
            
            // 创建节点数据              
            const node = {
              id: nodeId,
              uuid: roundData.uuid,
              index: 1, // 先设置为1，后面会根据父子关系重新计算
              // 位置信息：优先使用保存的位置，只有在真正需要自动布局时才设置为0
              x: parsedPosition?.x ?? (needsAutoLayout ? 0 : (index === 0 ? 400 : 300)),
              y: parsedPosition?.y ?? (needsAutoLayout ? 0 : (index === 0 ? 180 : (140 + index * 200))),
              width: parsedPosition?.width ?? 300,
              height: parsedPosition?.height ?? 200,
              children: [],
              identity: parsedPosition?.identity || generateRandomHexString(), // 从后端数据加载identity，如果没有则生成新的
              point: this.cleanPointField(parsedPosition?.point || roundData.point) || this.calculatePointForDisplay(index, strategyData.rounds), // 优先从position中获取point，如果没有则从roundData.point获取，最后才计算默认值
              data: {
                // 用户群体配置 - 统一使用数组格式
                lunaLabel: roundData.label ? (roundData.label.includes(',') ? roundData.label.split(',') : [roundData.label]) : [],
                roundId: roundData.roundId,
                // 每一轮次的唯一ID（用于前端显示，不参与接口交互）
                roundDataId: roundData.id,
                // 触达方式配置
                phoneType: roundData.callRule || '',
                method: roundData.method || (roundData.ivr ? 'ivr' : 'robot'),
                robotName: roundData.robotId || '',
                ivrTmplId: roundData.ivrTmplId || '',
                // 恢复 whatsapp 话术对象（如果后端返回了相关字段）
                waba: (roundData.method === 'whatapps' && roundData.language && roundData.templateName && roundData.templateContent) ? {
                  language: roundData.language,
                  templateType: strategyData.templateType,
                  templateName: roundData.templateName,
                  templateContent: roundData.templateContent
                } : null,
                dispose: roundData.dispose || 'NONE', // 是否识别语音信箱
                // 触达时间配置
                timeType: strategyData.timeType, // 需要根据实际情况设置
                // 对于固定时间类型，startTime和endTime是时间值（HH:mm:ss格式）
                // 对于间隔时间类型，startTime是间隔分钟数（字符串格式，如"3"），endTime为空
                startTime: roundData.startTime || '',
                endTime: strategyData.timeType === 'fixed' ? (roundData.endTime || '') : '',
                // 有效时段（间隔时间类型使用）
                invalidStartTime: strategyData.invalidStartTime || '',
                invalidEndTime: strategyData.invalidEndTime || '',
                invalidDelayCall: strategyData.invalidDelayCall || false,
                // 重拨配置
                interval: roundData.replayInterval || '',
                maxCount: roundData.maxReplayNumber, // 需要根据实际情况设置
                roundId: roundData.roundId,
                // 号码打散配置
                sameNumberNotSimultaneous: strategyData.callInterval || false,
                // 参数配置 - 确保包含所有参数，不仅仅是collectionParamCheck中的
                paramsList: this.paramsList.map(globalParam => {
                  // 检查这个参数是否在collectionParamCheck中（使用paramKey匹配）
                  const existingParam = roundData.collectionParamCheck ?
                    roundData.collectionParamCheck.find(p => p.name === globalParam.paramKey) : null;
                  return {
                    paramKey: globalParam.paramKey,
                    name: globalParam.name, // 保存name字段（用于显示）
                    list: [...globalParam.list], // 使用全局参数列表，包含所有可选选项
                    showLabel: !!existingParam, // 如果存在则显示
                    valueLabel: existingParam ? (existingParam.value.includes(',') ? existingParam.value.split(',') : [existingParam.value]) : []
                  };
                }),
                // 轮次信息
                // index: roundData.index
              },
              details: this.generateNodeDetails({
                label: roundData.label,
                repaymentStatus: roundData.repaymentStatus,
                ivr: roundData.ivr,
                method: roundData.method || (roundData.ivr ? 'ivr' : 'robot'),
                callRule: roundData.callRule,
                id: roundData.id, // 每一轮次的唯一ID（用于显示）
                roundId: roundData.roundId,
                startTime: this.formatTimeWithZeroSeconds(roundData.startTime) || '',
                endTime: this.formatTimeWithZeroSeconds(roundData.endTime) || '',
                robotName: roundData.robotId,
                robotId: roundData.robotId,
                ivrTmplId: roundData.ivrTmplId,
                intervalTime: roundData.intervalTime,
                callInterval: roundData.callInterval,
                collectionParamCheck: roundData.collectionParamCheck
              })
            };
            this.nodes.push(node);
          });
          // 根据point字段建立父子关系并重新计算index
          this.nodes.forEach((node, index) => {
            if (index === 0) {
              // 第一个节点是第一轮
              node.index = 1;
            } else {
              // 根据point字段找到父节点
              const pointParts = node.point.split(',');
              if (pointParts.length > 0) {
                const parentIdentity = pointParts[0];
                const parentNode = this.nodes.find(n => n.identity === parentIdentity);
                if (parentNode) {
                  // 建立父子关系
                  if (!parentNode.children) {
                    parentNode.children = [];
                  }
                  parentNode.children.push(node.id);
                  // 计算正确的轮次
                  node.index = parentNode.index + 1;
                } else {
                  // 如果找不到父节点，连接到前一个节点（默认的线性关系）
                  const prevNode = this.nodes[index - 1];
                  if (prevNode) {
                    if (!prevNode.children) {
                      prevNode.children = [];
                    }
                    prevNode.children.push(node.id);
                    node.index = prevNode.index + 1;
                  } else {
                    node.index = index + 1;
                  }
                }
              } else {
                // 如果point字段为空，连接到前一个节点（默认的线性关系）
                const prevNode = this.nodes[index - 1];
                if (prevNode) {
                  if (!prevNode.children) {
                    prevNode.children = [];
                  }
                  prevNode.children.push(node.id);
                  node.index = prevNode.index + 1;
                } else {
                  node.index = index + 1;
                }
              }
            }
          });
          
          // 如果需要自动布局，重新计算所有节点位置
          // 只有在真正没有位置信息时才使用自动布局
          if (needsAutoLayout) {
            // 再次检查：如果所有节点都没有有效的位置信息，才使用自动布局
            const hasAnyValidPosition = this.nodes.some(node => 
              node.x != null && node.y != null && (node.x !== 0 || node.y !== 0)
            );
            if (!hasAnyValidPosition) {
              this.applyAutoLayout();
            }
          }
          
          // 加载完节点后，调整开始节点位置，确保与第一个节点对齐
          const firstNode = this.nodes.find(n => n.index === 1);
          if (firstNode) {
            // 计算第一个节点的中心X坐标（节点宽度280px）
            const firstNodeCenterX = firstNode.x + (firstNode.width || 280) / 2;
            // 开始节点宽度60，半径30，要对齐中心：position.x = 中心X - 半径
            this.startNodePosition.x = firstNodeCenterX - 30;
          }
          
          // 选中第一个节点并同步到左侧配置
          if (this.nodes.length > 0) {
            this.selectedNodeId = this.nodes[0].id;
            this.currentRound = this.nodes[0].index;
            // 直接设置第一轮的数据到左侧配置
            const firstRoundData = this.nodes[0].data;
            const firstRoundNode = this.nodes[0];
            this.strategyForm.lunaLabel = Array.isArray(firstRoundData.lunaLabel) ? firstRoundData.lunaLabel : [firstRoundData.lunaLabel || ""];
            this.strategyForm.phoneType = firstRoundData.phoneType || "";
            this.strategyForm.method = firstRoundData.method || "";
            this.strategyForm.robotName = firstRoundData.robotName || "";
            this.strategyForm.ivrTmplId = firstRoundData.ivrTmplId || "";
            this.strategyForm.waba = firstRoundData.waba || null;
            this.strategyForm.dispose = firstRoundData.dispose || "NONE";
            this.strategyForm.startTime = firstRoundData.startTime || "";
            this.strategyForm.endTime = firstRoundData.endTime || "";
            this.strategyForm.interval = firstRoundData.interval || null;
            this.strategyForm.maxCount = firstRoundData.maxCount || null;
            this.strategyForm.sameNumberNotSimultaneous = firstRoundData.sameNumberNotSimultaneous || false;
            // 轮次ID显示逻辑：如果有子节点，显示第一个子节点的roundDataId（每一轮次的id）；否则显示当前节点的roundDataId
            // 注意：这个id只用于前端显示，不参与接口交互
            if (firstRoundNode.children && firstRoundNode.children.length > 0) {
              const firstChildId = firstRoundNode.children[0];
              const firstChildNode = this.nodes.find(n => n.id === firstChildId);
              if (firstChildNode && firstChildNode.data && firstChildNode.data.roundDataId) {
                this.strategyForm.roundId = firstChildNode.data.roundDataId;
              } else {
                this.strategyForm.roundId = firstRoundData.roundDataId || "";
              }
            } else {
              this.strategyForm.roundId = firstRoundData.roundDataId || "";
            }
            // 强制更新参数配置计算属性
            this.forceUpdateParams++;
            // 强制更新Vue响应式数据
            this.$forceUpdate();
          }
        } else {
  
        }
        // 解析红线连接
        this.parseRedLineConnectionsFromPoint();
        // 同步到 Vue Flow
        this.$nextTick(() => {
          // 清除旧的开始节点，确保使用新的对齐位置
          const oldStartNodeIndex = this.vueFlowNodes.findIndex(n => n.id === 'start-node');
          if (oldStartNodeIndex > -1) {
            this.vueFlowNodes.splice(oldStartNodeIndex, 1);
          }
          this.syncToVueFlow();
          // 不显示实时校验，只在提交时校验
          this.validateAllNodesConnection(false);
        });
      })
      console.log(this.strategyForm);
      
    },

    // 生成节点详情显示文本（只显示关键的4个字段）
    generateNodeDetails(roundData) {
      console.log(this.ivrList, 'this.updateSelectedNodeDetails()this.updateSelectedNodeDetails()');
      
      const details = [];
      // 优先使用每一轮次的id（roundData.id），如果没有则使用roundId
      // 这个id只用于前端显示，不参与接口交互
      if (roundData.id) {
        details.push({
          key: "id",
          value: roundData.id
        });
      } else if (roundData.roundId) {
        details.push({
          key: "id",
          value: roundData.roundId
        });
      }
      // 1. luna标签 - 优化显示
      if (roundData.label) {
        const labelNames = roundData.label.split(',').map(label => {
          const labelItem = this.labelList.find(item => item.label === label);
          return labelItem ? labelItem.name : label;
        });
        // 如果标签过多，只显示前2个，其余用省略号
        let displayValue, fullValue;
        if (labelNames.length > 2) {
          displayValue = labelNames.slice(0, 2).join(', ') + ` 等${labelNames.length}个`;
          fullValue = labelNames.join(', ');
        } else {
          displayValue = labelNames.join(', ');
          fullValue = displayValue;
        }
        // 如果文本过长，使用更短的省略号
        if (displayValue.length > 15) {
          displayValue = displayValue.substring(0, 15) + '...';
        }
        details.push({
          key: "luna标签",
          value: displayValue,
          fullValue: fullValue
        });
      } else {
        details.push({ key: "luna标签", value: "无" });
      }
      // 3. 触达方式 - 使用 label 而不是 value
      const methodValue = roundData.method || (roundData.ivr ? 'ivr' : 'robot');
      const methodItem = this.methodsList.find(
        (item) => item.value === methodValue
      );
      details.push({
        key: "触达方式",
        value: methodItem ? methodItem.label : methodValue
      });
      if (roundData.robotName || roundData.robotId) {
        const methodItem = this.robotList.find(
          (item) => item.id === roundData.robotName
        );
        details.push({
          key: "机器人名称",
          value: methodItem ? methodItem.name : roundData.method,
        });
      } else {
        details.push({ key: "机器人名称", value: "无" });
      }
      if (roundData.ivrTmplId) {
        const methodItem = this.ivrList.find(
          (item) => item.id === roundData.ivrTmplId
        );
        details.push({
          key: "话术名称",
          value: methodItem ? methodItem.name : roundData.method,
        });
      }
      // 5. 参数配置（显示全部参数）
      if (roundData.collectionParamCheck && roundData.collectionParamCheck.length > 0) {
        roundData.collectionParamCheck.forEach((param) => {
          details.push({
            key: param.name,
            value: param.value
          });
        });
      }
      return details;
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
      this.$message.info('点击目标节点完成连接，或点击空白区域取消');
      // 添加点击空白区域监听
      this.$nextTick(() => {
        document.addEventListener('click', this.handleBlankClick);
      });
    },

    selectNode(node) {
      if (this.isConnecting && this.connectionStart && this.connectionStart.id !== node.id) {
        // 检查是否可以连接
        if (this.canCreateConnection(this.connectionStart, node)) {
          // 更新目标节点的 point 字段
          // 如果源节点是第一轮，需要检查是否已有父节点
          if (this.connectionStart.index === 1) {
            // 先创建红线连接
            this.createRedLineConnection(this.connectionStart, node);
            const parentNode = this.nodes.find(n =>
              n.children && n.children.includes(node.id)
            );
            if (parentNode) {
              // 已有父节点，point应该包含父节点和第一轮
              this.updateNodePointForAllConnections(node);
            } else {
              // 没有父节点，直接设置为第一轮的identity
              node.point = this.connectionStart.identity;
              if (node.data) {
                node.data.point = this.connectionStart.identity;
              }
            }
          } else {
            // 其他情况使用红线连接逻辑（内部会调用 createRedLineConnection）
            this.updateNodePointForRedLine(node, this.connectionStart);
          }
          // 同步到 Vue Flow
          this.$nextTick(() => {
            this.syncToVueFlow();
          });
          this.cancelConnection();
          this.$message.success('连接创建成功');
        } else {
          // 连接失败，取消连接状态，避免后续事件重复触发
          this.cancelConnection();
        }
        return;
      }
      this.selectedNodeId = node.id;
      this.currentRound = node.index;
      // 同步节点数据到左侧配置
      this.syncNodeToLeftConfig();
      // 强制更新参数配置
      this.forceUpdateParams++;
      // 同步到 Vue Flow，确保选中状态正确显示
      this.$nextTick(() => {
        this.syncToVueFlow();
      });
    },

    // 检查是否可以创建连接
    canCreateConnection(startNode, endNode) {
      // 检查是否已存在相同的连接
      const existingConnection = this.customConnections.find(conn =>
        conn.from === startNode.id && conn.to === endNode.id
      );
      if (existingConnection) {
        this.$message.warning('连接已存在，无法重复连接');
        return false;
      }
      
      // 检查是否存在反向连接（防止循环连接）
      // 1. 检查自定义连接中的反向连接
      const reverseCustomConnection = this.customConnections.find(conn =>
        conn.from === endNode.id && conn.to === startNode.id
      );
      if (reverseCustomConnection) {
        this.$message.warning('不能创建反向连接，该节点已连接到当前节点');
        return false;
      }
      
      // 2. 检查父子关系中的反向连接（endNode 是否是 startNode 的父节点）
      if (endNode.children && endNode.children.includes(startNode.id)) {
        this.$message.warning('不能创建反向连接，该节点是当前节点的父节点');
        return false;
      }
      
      // 3. 检查目标节点是否已经是源节点的子节点（通过"添加子节点"功能创建的）
      // 如果 b 是通过 a 的"添加子节点"功能创建的，它们之间已经有父子关系，不能再通过连接功能创建连接
      if (startNode.children && startNode.children.includes(endNode.id)) {
        this.$message.warning('不能创建连接，该节点已经是当前节点的子节点');
        return false;
      }
      
      // 检查目标节点是否已经有红线连接
      const hasRedLineConnection = this.customConnections.find(conn =>
        conn.to === endNode.id
      );

      // 检查是否连接到第一轮节点
      if (endNode.index === 1) {
        this.$message.warning('不能连接到第一轮节点');
        return false;
      }
      return true;
    },


    // 根据point字段解析红线连接
    parseRedLineConnectionsFromPoint() {
      // 清空现有的自定义连接
      this.customConnections = [];
      // 遍历所有节点，解析point字段中的红线连接
      this.nodes.forEach(node => {
        if (!node.point || node.point === 'ALL') {
          return; // 跳过没有point或point为ALL的节点
        }
        
        if (node.point.includes(',')) {
          // point字段包含逗号，说明有红线连接
          const pointParts = node.point.split(',').map(p => p.trim()).filter(p => p); // 去除空格和空值
          if (pointParts.length >= 2) {
            const parentIdentity = pointParts[0];
            const redLineSourceIdentities = [...new Set(pointParts.slice(1))]; // 获取所有红线源节点并去重
            
            // 找到父节点
            const parentNode = this.nodes.find(n => n.identity === parentIdentity);
            
            // 为每个红线源节点创建连接
            redLineSourceIdentities.forEach(sourceIdentity => {
              const sourceNode = this.nodes.find(n => n.identity === sourceIdentity);
              if (parentNode && sourceNode && sourceNode.id !== node.id) {
                // 创建红线连接（确保源节点和目标节点不是同一个）
                this.createRedLineConnection(sourceNode, node);
              }
            });
          }
        }
      });
    },

    // 创建红线连接（简化版，Vue Flow 处理路径）
    createRedLineConnection(startNode, endNode) {
      // 检查是否已存在相同的连接，避免重复创建
      const existingConnection = this.customConnections.find(conn =>
        conn.from === startNode.id && conn.to === endNode.id
      );
      if (existingConnection) {
        return; // 连接已存在，直接返回
      }
      this.customConnections.push({
        from: startNode.id,
        to: endNode.id,
        fromNode: startNode,
        toNode: endNode,
        isRedLine: true
      });
    },

    // 更新节点的point字段，包含所有连接（父节点和红线连接）
    updateNodePointForAllConnections(targetNode) {
      // 如果目标节点是第一轮，不需要修改point
      if (targetNode.index === 1) {
        return;
      }
      
      // 获取目标节点的父节点（通过children关系找到）
      const parentNode = this.nodes.find(node =>
        node.children && node.children.includes(targetNode.id)
      );
      
      // 获取所有红线连接（自定义连接）
      const redLineConnections = this.customConnections.filter(conn => conn.to === targetNode.id);
      const redLineSourceIdentities = redLineConnections
        .map(conn => conn.fromNode.identity)
        .filter(identity => identity); // 过滤掉无效的identity
      
      if (!parentNode) {
        // 如果没有父节点，但有红线连接，使用第一个红线连接的源节点作为父节点
        if (redLineSourceIdentities.length > 0) {
          const firstSourceIdentity = redLineSourceIdentities[0];
          const remainingIdentities = redLineSourceIdentities.slice(1);
          
          if (remainingIdentities.length > 0) {
            // 有多个红线连接，point格式：第一个源节点identity,其他源节点identity
            const uniqueConnections = [...new Set(remainingIdentities)];
            const newPoint = `${firstSourceIdentity},${uniqueConnections.join(',')}`;
            targetNode.point = newPoint;
            if (targetNode.data) {
              targetNode.data.point = newPoint;
            }
          } else {
            // 只有一个红线连接，point就是源节点的identity
            targetNode.point = firstSourceIdentity;
            if (targetNode.data) {
              targetNode.data.point = firstSourceIdentity;
            }
          }
        }
        // 如果既没有父节点也没有红线连接，point保持为'ALL'（已经在删除时设置）
        return;
      }
      
      // 有父节点的情况：获取所有非父节点的红线连接
      const nonParentRedLineIdentities = redLineSourceIdentities.filter(
        identity => identity !== parentNode.identity
      );
      
      // 构建point值：父节点identity,所有红线源节点identity（去重）
      if (nonParentRedLineIdentities.length > 0) {
        const uniqueRedLineConnections = [...new Set(nonParentRedLineIdentities)];
        const newPoint = `${parentNode.identity},${uniqueRedLineConnections.join(',')}`;
        targetNode.point = newPoint;
        if (targetNode.data) {
          targetNode.data.point = newPoint;
        }
      } else {
        // 只有父节点连接，没有红线连接
        targetNode.point = parentNode.identity;
        if (targetNode.data) {
          targetNode.data.point = parentNode.identity;
        }
      }
    },

    // 更新节点的point字段，添加红线连接标识
    updateNodePointForRedLine(targetNode, sourceNode) {
      // 先创建红线连接（内部已检查重复，不会重复创建）
      this.createRedLineConnection(sourceNode, targetNode);
      // 然后更新point字段，包含所有连接
      this.updateNodePointForAllConnections(targetNode);
    },

    // 更新源节点的point字段，让它包含目标节点（用于简化版连线）
    // sourceNode 连接到 targetNode，表示 sourceNode 的选择范围包含 targetNode
    updateSourceNodePointForConnection(sourceNode, targetNode) {
      if (sourceNode.index === 1) {
        return; // 第一轮不需要更新
      }
      
      // 获取 sourceNode 的父节点（通过children关系找到）
      const parentNode = this.nodes.find(node =>
        node.children && node.children.includes(sourceNode.id)
      );
      
      // 获取所有连接到 sourceNode 的红线连接（从其他节点连接到 sourceNode）
      const redLineConnections = this.customConnections.filter(conn => conn.to === sourceNode.id);
      const redLineSourceIdentities = redLineConnections
        .map(conn => conn.fromNode.identity)
        .filter(identity => identity);
      
      // 构建新的 point 值：包含父节点和所有红线连接的源节点，以及当前连接的 targetNode
      const allSourceIdentities = [];
      
      // 如果有父节点，先添加父节点
      if (parentNode) {
        allSourceIdentities.push(parentNode.identity);
      }
      
      // 添加所有红线连接的源节点（不包括 targetNode，因为我们要单独添加）
      redLineSourceIdentities.forEach(identity => {
        if (identity !== targetNode.identity && !allSourceIdentities.includes(identity)) {
          allSourceIdentities.push(identity);
        }
      });
      
      // 添加当前连接的 targetNode
      if (!allSourceIdentities.includes(targetNode.identity)) {
        allSourceIdentities.push(targetNode.identity);
      }
      
      // 更新 sourceNode 的 point 字段
      if (allSourceIdentities.length > 0) {
        const newPoint = allSourceIdentities.join(',');
        sourceNode.point = newPoint;
        if (sourceNode.data) {
          sourceNode.data.point = newPoint;
        }
      } else {
        // 如果没有父节点也没有其他连接，point 应该是 'ALL'
        sourceNode.point = 'ALL';
        if (sourceNode.data) {
          sourceNode.data.point = 'ALL';
        }
      }
    },

    updateNodeConnectionInfo(node) {
      // 查找连接到该节点的所有连接
      const incomingConnections = this.customConnections.filter(conn => conn.to === node.id);
      if (incomingConnections.length > 0) {
        // 在节点详情中添加连接信息
        const connectionInfo = incomingConnections.map(conn => `来自${conn.from}`).join(', ');
        // 确保节点有details数组
        if (!node.details) {
          node.details = [];
        }
        // 移除旧的连接信息
        node.details = node.details.filter(detail => detail.key !== '连接来源');
        // 添加新的连接信息
        // 更新节点尺寸
        this.updateNodeSize(node);
      }
    },

    deleteCustomConnection(index) {
      const connection = this.customConnections[index];
      if (connection) {
        const targetNode = connection.toNode;
        // 先删除连接
        this.customConnections.splice(index, 1);
        
        // 根据实际的连接关系重新计算目标节点的 point 字段
        if (targetNode && targetNode.index !== 1) {
          // 检查是否还有任何连接（普通连接或红线连接）
          const hasParentConnection = this.nodes.some(n => 
            n.children && n.children.includes(targetNode.id)
          );
          const hasRedLineConnection = this.customConnections.some(conn => 
            conn.to === targetNode.id
          );
          
          if (!hasParentConnection && !hasRedLineConnection) {
            // 如果没有任何连接了，point应该设置为'ALL'
            targetNode.point = 'ALL';
            if (targetNode.data) {
              targetNode.data.point = 'ALL';
            }
            // 同步更新 vueFlowNodes 中的节点数据
            const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(targetNode.id));
            if (vueFlowNode && vueFlowNode.data) {
              vueFlowNode.data.point = 'ALL';
            }
          } else {
            // 如果还有连接，根据实际连接关系重新计算 point
            this.updateNodePointForAllConnections(targetNode);
            // 同步更新 vueFlowNodes 中的节点数据
            const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(targetNode.id));
            if (vueFlowNode && vueFlowNode.data) {
              vueFlowNode.data.point = targetNode.point;
            }
          }
        }
        
        // 更新目标节点的连接信息
        this.updateNodeConnectionInfo(targetNode);
        this.$message.success('连接已删除');
      }
    },

    // 清理节点的point字段中的红线连接标识
    clearNodePointForRedLine(targetNode, sourceNodeToRemove = null) {
      // 如果目标节点是第一轮，不需要修改point
      if (targetNode.index === 1) {
        return;
      }
      // 获取目标节点的父节点（通过children关系找到）
      const parentNode = this.nodes.find(node =>
        node.children && node.children.includes(targetNode.id)
      );
      
      // 如果没有父节点连接，说明节点没有任何连接了，point应该设置为'ALL'
      if (!parentNode) {
        targetNode.point = 'ALL';
        if (targetNode.data) {
          targetNode.data.point = 'ALL';
        }
        return;
      }
      
      if (sourceNodeToRemove) {
        // 只移除指定的红线连接
        const pointParts = targetNode.point.split(',');
        if (pointParts.length >= 2) {
          const parentIdentity = pointParts[0];
          const redLineSourceIdentities = [...new Set(pointParts.slice(1))]; // 去重
          // 移除指定的红线连接
          const updatedRedLineConnections = redLineSourceIdentities.filter(
            identity => identity !== sourceNodeToRemove.identity
          );
          // 构建新的point值
          const newPoint = updatedRedLineConnections.length > 0
            ? `${parentIdentity},${updatedRedLineConnections.join(',')}`
            : parentIdentity;
          // 更新节点的point字段
          targetNode.point = newPoint;
          // 如果节点有保存的数据，也更新data中的point
          if (targetNode.data) {
            targetNode.data.point = newPoint;
          }
        }
      } else {
        // 移除所有红线连接，只保留父节点连接
        const newPoint = parentNode.identity;
        // 更新节点的point字段
        targetNode.point = newPoint;
        // 如果节点有保存的数据，也更新data中的point
        if (targetNode.data) {
          targetNode.data.point = newPoint;
        }
      }
      // 强制更新节点详情
      this.updateSelectedNodeDetails();
    },

    cancelConnection() {
      this.isConnecting = false;
      this.connectionStart = null;
      document.removeEventListener('click', this.handleBlankClick);
    },

    handleBlankClick(event) {
      if (this.isConnecting) {
        // 检查点击的是否是空白区域
        this.cancelConnection();
        this.$message.info('已取消连接');
      }
    },

    // 轮次校验错误时的视觉反馈
    showNodeValidationError(nodeId, errorMessage) {
      // 设置错误状态（Vue 3 直接赋值即可）
      this.nodeValidationErrors[nodeId] = {
        hasError: true,
        message: errorMessage,
        timestamp: Date.now()
      };

      // 添加抖动效果
      this.shakeNode(nodeId);

      // 同步到 Vue Flow，让错误状态立即显示
      this.$nextTick(() => {
        this.syncToVueFlow();
      });

      // 不再自动清除错误状态，让错误状态持续显示直到问题解决
      // 错误状态会在 checkRoundIntervalTime 返回 false 时通过 clearAllNodeValidationErrors 清除
    },

    // 节点抖动效果
    shakeNode(nodeId) {
      const nodeElement = document.querySelector(`[data-node-id="${nodeId}"]`);
      if (nodeElement) {
        // 添加抖动动画类
        nodeElement.classList.add('node-shake');

        // 500ms后移除抖动类
        setTimeout(() => {
          nodeElement.classList.remove('node-shake');
        }, 500);
      }
    },

    // 清除所有轮次校验错误
    clearAllNodeValidationErrors() {
      this.nodeValidationErrors = {};
    },

    // 检查节点是否有校验错误
    hasNodeValidationError(nodeId) {
      return this.nodeValidationErrors[nodeId] && this.nodeValidationErrors[nodeId].hasError;
    },

    // 检查节点是否有连接线（普通连接或红线连接）
    checkNodeHasConnection(node) {
      // 第一轮节点自动连接到开始节点，不需要检查
      if (node.index === 1) {
        return true;
      }
      
      // 检查是否有普通连接（作为某个节点的子节点）
      const hasParentConnection = this.nodes.some(n => 
        n.children && n.children.includes(node.id)
      );
      
      // 检查是否有红线连接（作为某个节点的目标节点）
      const hasRedLineConnection = this.customConnections.some(conn => 
        conn.to === node.id
      );
      
      return hasParentConnection || hasRedLineConnection;
    },

    // 检查所有节点是否有连接线，对于没有连接线的节点显示红色边框
    // 只在保存策略时调用，用于显示校验错误
    validateAllNodesConnection(showError = true) {
      // 清除之前的连接校验错误
      Object.keys(this.nodeValidationErrors).forEach(nodeId => {
        if (this.nodeValidationErrors[nodeId].type === 'connection') {
          delete this.nodeValidationErrors[nodeId];
        }
      });
      
      // 检查所有节点（除了第一轮节点）
      this.nodes.forEach(node => {
        if (node.index !== 1 && !this.checkNodeHasConnection(node)) {
          // 只有需要显示错误时才设置错误状态
          if (showError) {
            // 没有连接线的节点，显示红色边框
            this.nodeValidationErrors[node.id] = {
              hasError: true,
              type: 'connection',
              message: '该节点没有连接线，请手动连接',
              timestamp: Date.now()
            };
          }
        }
      });
      
      // 只有需要显示错误时才同步到 Vue Flow
      if (showError) {
        this.$nextTick(() => {
          this.syncToVueFlow();
        });
      }
    },

    // ========== Vue Flow 相关方法 ==========
    
    /**
     * 同步节点数据到 Vue Flow
     */
    syncToVueFlow() {
      // 转换节点，并将验证错误状态传递到节点数据中
      const vueFlowNodes = convertToVueFlowNodes(this.nodes).map(node => {
        // 检查该节点是否有验证错误
        const hasError = this.hasNodeValidationError(Number(node.id));
        // 检查该节点是否被选中
        const isSelected = this.selectedNodeId === Number(node.id);
        return {
          ...node,
          selected: isSelected, // 设置选中状态
          data: {
            ...node.data,
            hasError: hasError // 传递验证错误状态
          }
        };
      });
      
      // 计算开始节点位置：优先使用用户拖动后的位置
      const existingStartNode = this.vueFlowNodes.find(n => n.id === 'start-node');
      let startPosition;
      // 优先使用已保存的 startNodePosition（用户拖动后的位置）
      if (this.startNodePosition && (this.startNodePosition.x !== 100 || this.startNodePosition.y !== 50)) {
        startPosition = {
          x: this.startNodePosition.x,
          y: this.startNodePosition.y || 50
        };
      } else if (existingStartNode) {
        // 如果已存在但 startNodePosition 未设置，保留当前位置
        startPosition = existingStartNode.position;
      } else {
        // 根据第一个节点计算开始节点位置（初始化时对齐到第一个节点中心）
        const firstNode = vueFlowNodes.find(n => n.data.index === 1);
        if (firstNode) {
          // 第一个节点中心 x = firstNode.position.x + width/2
          const firstNodeCenterX = firstNode.position.x + (firstNode.data.width || 280) / 2;
          // 开始节点宽度60，半径30，要对齐中心：position.x = 中心X - 半径
          const startNodeX = firstNodeCenterX - 30;
          startPosition = {
            x: startNodeX,
            y: 50
          };
          // 同时更新 startNodePosition，确保下次同步时使用正确的位置
          this.startNodePosition = {
            x: startNodeX,
            y: 50
          };
        } else {
          startPosition = { x: 390, y: 50 };
        }
      }
      
      this.vueFlowNodes = [
        createStartNode(startPosition),
        ...vueFlowNodes
      ];
      
      // 转换边
      const nodeEdges = convertToVueFlowEdges(this.nodes, this.customConnections);
      const startEdge = getStartNodeEdge(this.nodes);
      this.vueFlowEdges = [...startEdge, ...nodeEdges];
      
      this.vueFlowReady = true;
    },

    /**
     * 从 Vue Flow 同步回节点数据
     */
    syncFromVueFlow() {
      // 保存开始节点的位置
      const startNode = this.vueFlowNodes.find(n => n.id === 'start-node');
      if (startNode) {
        this.startNodePosition = {
          x: startNode.position.x,
          y: startNode.position.y
        };
      }
      
      // 过滤掉开始节点
      const strategyNodes = this.vueFlowNodes.filter(n => n.id !== 'start-node');
      
      // 转换回原格式
      this.nodes = convertFromVueFlowNodes(strategyNodes);
      
      // 提取连接关系
      const { parentChildRelations, customConnections } = extractConnectionsFromEdges(
        this.vueFlowEdges, 
        this.nodes
      );
      
      // 更新节点的 children 属性
      updateNodeChildren(this.nodes, parentChildRelations);
      
      // 更新自定义连接
      this.customConnections = customConnections;
    },

    /**
     * Vue Flow 节点点击事件
     */
    onVueFlowNodeClick(event) {
      // Vue Flow 可能传递不同的事件结构，需要兼容处理
      const node = event?.node || event;
      
      if (!node || !node.id) {
        console.warn('Invalid node click event:', event);
        return;
      }
      
      if (node.id === 'start-node') return;
      
      const nodeId = Number(node.id);
      const targetNode = this.nodes.find(n => n.id === nodeId);
      
      if (targetNode) {
        // 先清除时间轴多选状态，确保只显示单个节点的时间范围
        this.timeAxisSelectedNodeIds = [];
        // 然后选中节点
        this.selectNode(targetNode);
      }
    },

    /**
     * 时间轴节点点击事件 - 定位到对应节点，并高亮所有相同时间的节点
     */
    handleTimeAxisNodeClick(node) {
      if (!node || !node.id) {
        return;
      }
      
      const nodeData = node.data || {};
      
      // 获取当前节点的时间（用于匹配相同时间的节点）
      // 对于固定时间类型，使用 startTime；对于间隔时间类型，使用 invalidStartTime
      let targetTime = null;
      if (nodeData.timeType === 'fixed' && nodeData.startTime) {
        targetTime = nodeData.startTime;
      } else if (nodeData.timeType === 'interval_f' && nodeData.invalidStartTime) {
        targetTime = nodeData.invalidStartTime;
      }
      
      if (!targetTime) {
        return;
      }
      
      // 找到所有相同开始时间的节点
      const sameTimeNodes = this.nodes.filter(n => {
        const nData = n.data || {};
        if (nData.timeType === 'fixed' && nData.startTime) {
          return nData.startTime === targetTime;
        } else if (nData.timeType === 'interval_f' && nData.invalidStartTime) {
          return nData.invalidStartTime === targetTime;
        }
        return false;
      });
      
      // 更新时间轴选中的节点ID列表
      const timeAxisSelectedIds = sameTimeNodes.map(n => n.id);
      
      // 选中第一个节点（用于左侧配置面板显示）
      if (sameTimeNodes.length > 0) {
        // 先设置时间轴选中状态，避免被 selectNode 清除
        this.timeAxisSelectedNodeIds = timeAxisSelectedIds;
        // 然后选中节点（这会清除时间轴选中状态，但我们在之后重新设置）
        this.selectedNodeId = sameTimeNodes[0].id;
        this.currentRound = sameTimeNodes[0].index;
        // 重新设置时间轴选中状态
        this.timeAxisSelectedNodeIds = timeAxisSelectedIds;
        // 同步节点数据到左侧配置
        this.syncNodeToLeftConfig();
        // 强制更新参数配置
        this.forceUpdateParams++;
      }
      
      // 定位到第一个节点（使用 Vue Flow 的 fitView）
      this.$nextTick(() => {
        const vueFlowInstance = this.$refs.vueFlowInstance;
        if (vueFlowInstance && sameTimeNodes.length > 0) {
          try {
            // 查找对应的 Vue Flow 节点
            const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(sameTimeNodes[0].id));
            if (vueFlowNode) {
              // 使用 fitView 定位到指定节点
              if (vueFlowInstance.fitView) {
                vueFlowInstance.fitView({
                  nodes: [{ id: String(sameTimeNodes[0].id) }],
                  padding: 0.2,
                  duration: 300
                });
              } else {
                // 备用方案：直接设置视口位置
                const nodeX = vueFlowNode.position.x;
                const nodeY = vueFlowNode.position.y;
                const container = this.$refs.mindmapContainer;
                if (container) {
                  const containerWidth = container.clientWidth;
                  const containerHeight = container.clientHeight;
                  
                  // 计算需要移动的距离，使节点居中
                  const targetX = -nodeX + containerWidth / 2;
                  const targetY = -nodeY + containerHeight / 2;
                  
                  // 使用 transform 或者 Vue Flow 的 API
                  if (vueFlowInstance.setViewport) {
                    vueFlowInstance.setViewport({
                      x: targetX,
                      y: targetY,
                      zoom: vueFlowInstance.getViewport?.()?.zoom || 1
                    }, { duration: 300 });
                  }
                }
              }
            }
          } catch (error) {
            console.warn('Failed to fit view to node:', error);
          }
        }
      });
    },

    /**
     * Vue Flow 节点拖拽开始事件
     * 在拖动开始前保存当前节点的参数数据
     */
    onVueFlowNodeDragStart(event) {
      const node = event?.node || event;
      
      if (!node || node.id === 'start-node') {
        return;
      }
      
      const nodeId = Number(node.id);
      const targetNode = this.nodes.find(n => n.id === nodeId);
      
      // 如果拖动的节点是当前选中的节点，在拖动前保存参数数据
      if (targetNode && nodeId === this.selectedNodeId) {
        // 确保节点的 paramsList 数据是最新的（从 currentNodeParams 获取）
        if (!targetNode.data) {
          targetNode.data = {};
        }
        if (!targetNode.data.paramsList) {
          targetNode.data.paramsList = [];
        }
        
        // 从计算属性 currentNodeParams 同步参数数据到节点
        const currentParams = this.currentNodeParams;
        currentParams.forEach((param, index) => {
          if (!targetNode.data.paramsList[index]) {
            targetNode.data.paramsList[index] = {
              paramKey: param.paramKey,
              list: [...param.list],
              showLabel: false,
              valueLabel: []
            };
          }
          // 更新参数值
          targetNode.data.paramsList[index].showLabel = param.showLabel;
          targetNode.data.paramsList[index].valueLabel = param.valueLabel;
        });
        
        // 同步到 Vue Flow 节点数据
        const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(nodeId));
        if (vueFlowNode && vueFlowNode.data) {
          vueFlowNode.data.paramsList = targetNode.data.paramsList.map(param => ({
            paramKey: param.paramKey,
            name: param.name, // 保存name字段
            list: [...param.list],
            showLabel: param.showLabel,
            valueLabel: param.valueLabel
          }));
        }
      }
    },

    /**
     * Vue Flow 节点拖拽结束事件
     */
    onVueFlowNodeDragStop(event) {
      const node = event?.node || event;
      
      if (!node) {
        console.warn('Invalid node drag event:', event);
        return;
      }
      
      // 如果是开始节点，只更新位置，不进行其他处理
      if (node.id === 'start-node') {
        // 保存开始节点的位置
        if (node.position) {
          this.startNodePosition = {
            x: node.position.x,
            y: node.position.y
          };
        }
        return;
      }
      
      // 保存拖动前的选中节点ID
      const previousSelectedNodeId = this.selectedNodeId;
      
      this.syncFromVueFlow();
      
      // 拖动后确保选中节点的数据正确同步到左侧配置面板
      if (previousSelectedNodeId) {
        // 确保 selectedNodeId 仍然有效（节点没有被删除）
        const stillExists = this.nodes.find(n => n.id === previousSelectedNodeId);
        if (stillExists) {
          this.$nextTick(() => {
            // 强制更新参数配置计算属性
            this.forceUpdateParams++;
            // 如果当前选中的节点正好是被拖动的节点，重新同步数据
            if (this.selectedNodeId === previousSelectedNodeId) {
              this.syncNodeToLeftConfig();
            }
          });
        }
      }
      
      // 保存历史记录
      this.saveHistory();
    },

    /**
     * Vue Flow 连接创建事件
     */
    onVueFlowConnect(params) {
      if (!params || !params.source || !params.target) {
        console.warn('Invalid connect params:', params);
        return;
      }
      
      // 阻止连接到开始节点
      if (params.target === 'start-node') {
        this.$message.warning('不能连接到开始节点');
        return;
      }
      
      // 阻止连接到第一轮节点
      const targetNode = this.nodes.find(n => String(n.id) === params.target);
      if (targetNode && targetNode.index === 1) {
        // 如果是在连接状态下（通过点击按钮连接），提示已经在 canCreateConnection 中显示过了
        // 这里只处理通过拖拽连接的情况
        if (!this.isConnecting) {
          this.$message.warning('不能连接到第一轮节点');
        }
        return;
      }
      
      // 检查是否已存在连接
      const existingEdge = this.vueFlowEdges.find(
        e => e.source === params.source && e.target === params.target
      );
      
      if (existingEdge) {
        this.$message.warning('连接已存在');
        return;
      }
      
      const sourceNode = this.nodes.find(n => String(n.id) === params.source);
      if (!sourceNode || !targetNode) {
        return;
      }
      
      // 检查是否存在反向连接（防止循环连接）
      // 1. 检查自定义连接中的反向连接
      const reverseCustomConnection = this.customConnections.find(conn =>
        conn.from === targetNode.id && conn.to === sourceNode.id
      );
      if (reverseCustomConnection) {
        this.$message.warning('不能创建反向连接，该节点已连接到当前节点');
        return;
      }
      
      // 2. 检查父子关系中的反向连接（targetNode 是否是 sourceNode 的父节点）
      if (targetNode.children && targetNode.children.includes(sourceNode.id)) {
        this.$message.warning('不能创建反向连接，该节点是当前节点的父节点');
        return;
      }
      
      // 3. 检查目标节点是否已经是源节点的子节点（通过"添加子节点"功能创建的）
      // 如果 b 是通过 a 的"添加子节点"功能创建的，它们之间已经有父子关系，不能再通过连接功能创建连接
      if (sourceNode.children && sourceNode.children.includes(targetNode.id)) {
        this.$message.warning('不能创建连接，该节点已经是当前节点的子节点');
        return;
      }
      
      // 4. 检查 Vue Flow edges 中的反向连接
      const reverseEdge = this.vueFlowEdges.find(
        e => e.source === params.target && e.target === params.source
      );
      if (reverseEdge) {
        this.$message.warning('不能创建反向连接，该节点已连接到当前节点');
        return;
      }
      
      // 检查是否是普通连接（父子关系）
      // 如果源节点是目标节点的直接父节点（通过children关系），这是普通连接
      const isParentChildConnection = sourceNode.children && sourceNode.children.includes(targetNode.id);
      
      if (isParentChildConnection) {
        // 这是普通连接（蓝线），已经在children关系中
        // 只需要更新point字段，包含父节点和所有红线连接
        this.updateNodePointForAllConnections(targetNode);
      } else {
        // 这是自定义连接（蓝线，虚线样式）
        // 检查是否已经在 customConnections 中存在（避免重复创建）
        const existingCustomConnection = this.customConnections.find(conn =>
          conn.from === sourceNode.id && conn.to === targetNode.id
        );
        
        if (!existingCustomConnection) {
          // 创建新的自定义连接
          const edgeCustomId = `edge-custom-${Date.now()}`;
          const newEdge = {
            id: edgeCustomId,
            source: params.source,
            target: params.target,
            type: 'straight',
            animated: true,
            style: {
              stroke: '#1890ff', // 统一使用蓝色
              strokeWidth: 2,
              strokeDasharray: '5,5' // 虚线样式区分自定义连接
            },
            markerEnd: MarkerType.ArrowClosed,
            data: {
              isCustom: true,
              edgeId: edgeCustomId
            }
          };
          
          this.vueFlowEdges.push(newEdge);
          this.syncFromVueFlow();
          
          // 更新目标节点的 point 字段
          if (sourceNode.index === 1) {
            // 如果源节点是第一轮，需要检查是否已有父节点
            const parentNode = this.nodes.find(node =>
              node.children && node.children.includes(targetNode.id)
            );
            if (parentNode) {
              // 已有父节点，point应该包含父节点和第一轮
              this.updateNodePointForAllConnections(targetNode);
            } else {
              // 没有父节点，直接设置为第一轮的identity
              targetNode.point = sourceNode.identity;
              if (targetNode.data) {
                targetNode.data.point = sourceNode.identity;
              }
            }
          } else {
            // 其他情况使用红线连接逻辑（内部已检查重复，不会重复创建）
            this.updateNodePointForRedLine(targetNode, sourceNode);
          }
        } else {
          // 连接已存在，只需要同步到 Vue Flow（可能 edge 已存在但 customConnections 未同步）
          this.syncToVueFlow();
        }
      }
      
      // 不显示实时校验，只在提交时校验
      this.$nextTick(() => {
        this.validateAllNodesConnection(false);
      });
      
      // 只有在真正创建了新连接时才显示提示
      // 如果连接已存在于 customConnections 中，说明是通过点击按钮创建的，已经在 selectNode 中显示过提示了
      if (!existingCustomConnection && !isParentChildConnection) {
        this.$message.success('连接创建成功');
      }
    },

    /**
     * Vue Flow 边删除事件
     */
    onVueFlowEdgeRemove(edges) {
      if (!edges || !Array.isArray(edges)) {
        console.warn('Invalid edges:', edges);
        return;
      }
      
      // 收集所有受影响的节点ID（目标节点）
      const affectedNodeIds = new Set();
      
      edges.forEach(edge => {
        if (!edge) return;
        // 记录受影响的目标节点
        affectedNodeIds.add(Number(edge.target));
      });
      
      // 先同步数据，确保连接关系已更新
      this.syncFromVueFlow();
      
      // 根据实际的连接关系重新计算所有受影响节点的 point 字段
      affectedNodeIds.forEach(nodeId => {
        const targetNode = this.nodes.find(n => n.id === nodeId);
        if (targetNode && targetNode.index !== 1) {
          // 检查是否还有任何连接（普通连接或红线连接）
          const hasParentConnection = this.nodes.some(n => 
            n.children && n.children.includes(targetNode.id)
          );
          const hasRedLineConnection = this.customConnections.some(conn => 
            conn.to === targetNode.id
          );
          
          if (!hasParentConnection && !hasRedLineConnection) {
            // 如果没有任何连接了，point应该设置为'ALL'
            targetNode.point = 'ALL';
            if (targetNode.data) {
              targetNode.data.point = 'ALL';
            }
            // 同步更新 vueFlowNodes 中的节点数据
            const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(targetNode.id));
            if (vueFlowNode && vueFlowNode.data) {
              vueFlowNode.data.point = 'ALL';
            }
          } else {
            // 如果还有连接，根据实际连接关系重新计算 point
            this.updateNodePointForAllConnections(targetNode);
            // 同步更新 vueFlowNodes 中的节点数据
            const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(targetNode.id));
            if (vueFlowNode && vueFlowNode.data) {
              vueFlowNode.data.point = targetNode.point;
            }
          }
        }
      });
      
      // 不显示实时校验，只在提交时校验
      this.$nextTick(() => {
        this.validateAllNodesConnection(false);
      });
    },

    /**
     * Vue Flow 边标签点击事件（用于删除自定义连接）
     */
    onVueFlowEdgeClick(event) {
      if (!event || !event.edge) {
        console.warn('Invalid edge click event:', event);
        return;
      }
      
      const edge = event.edge;
      
      // 只处理自定义连接（红线）的点击
      if (edge.data && edge.data.isCustom) {
        // 确认删除
        this.$confirm('确定要删除这条连接线吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(() => {
          // 删除边
          const edgeIndex = this.vueFlowEdges.findIndex(e => e.id === edge.id);
          if (edgeIndex > -1) {
            this.vueFlowEdges.splice(edgeIndex, 1);
          }
          
          // 先同步数据，确保连接关系已更新
          this.syncFromVueFlow();
          
          // 根据实际的连接关系重新计算目标节点的 point 字段
          const targetNode = this.nodes.find(n => String(n.id) === edge.target);
          if (targetNode && targetNode.index !== 1) {
            // 检查是否还有任何连接（普通连接或红线连接）
            const hasParentConnection = this.nodes.some(n => 
              n.children && n.children.includes(targetNode.id)
            );
            const hasRedLineConnection = this.customConnections.some(conn => 
              conn.to === targetNode.id
            );
            
            if (!hasParentConnection && !hasRedLineConnection) {
              // 如果没有任何连接了，point应该设置为'ALL'
              targetNode.point = 'ALL';
              if (targetNode.data) {
                targetNode.data.point = 'ALL';
              }
              // 同步更新 vueFlowNodes 中的节点数据
              const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(targetNode.id));
              if (vueFlowNode && vueFlowNode.data) {
                vueFlowNode.data.point = 'ALL';
              }
            } else {
              // 如果还有连接，根据实际连接关系重新计算 point
              this.updateNodePointForAllConnections(targetNode);
              // 同步更新 vueFlowNodes 中的节点数据
              const vueFlowNode = this.vueFlowNodes.find(n => String(n.id) === String(targetNode.id));
              if (vueFlowNode && vueFlowNode.data) {
                vueFlowNode.data.point = targetNode.point;
              }
            }
          }
          
          // 不显示实时校验，只在提交时校验
          this.$nextTick(() => {
            this.validateAllNodesConnection(false);
          });
          
          this.$message.success('连接已删除');
        }).catch(() => {
          // 取消删除
        });
      }
    },

    /**
     * 节点操作事件处理
     */
    // 节点事件处理 - 已移至nodeEventHandlers.js
    handleNodeCopy(event) {
      this.nodeEventHandlers.handleNodeCopy(event);
    },

    handleNodeDelete(event) {
      this.nodeEventHandlers.handleNodeDelete(event);
    },

    onVueFlowNodesChange(changes) {
      this.nodeEventHandlers.onVueFlowNodesChange(changes);
    },

    handleNodeConnect(event) {
      this.nodeEventHandlers.handleNodeConnect(event);
    },

    handleNodeAddChild(event) {
      this.nodeEventHandlers.handleNodeAddChild(event);
    },

    // ========== 历史记录管理方法 - 已移至historyManager.js ==========
    
    saveHistory() {
      this.historyManager.saveHistory();
    },
    
    undo() {
      this.historyManager.undo();
    },
    
    redo() {
      this.historyManager.redo();
    },
    
    restoreHistory(snapshot) {
      this.historyManager.restoreHistory(snapshot);
    },
    
    clearHistory() {
      this.historyManager.clearHistory();
    },
    
    initHistory() {
      this.historyManager.initHistory();
    },
    
    /**
     * 切换缩略地图显示/隐藏
     */
    toggleMiniMap() {
      this.showMiniMap = !this.showMiniMap;
    },

    toggleTimeAxis() {
      this.showTimeAxis = !this.showTimeAxis;
    },
    
    
    /**
     * 检查是否需要自动布局
     * @param {Array} rounds - 轮次数据数组
     * @returns {Boolean} 是否需要自动布局
     */
    checkNeedsAutoLayout(rounds) {
      if (!rounds || rounds.length === 0) return false;
      
      // 检查是否所有节点都没有位置信息，或位置信息无效
      let validPositionCount = 0;
      let parsedPositions = [];
      
      for (let round of rounds) {
        try {
          if (round.position) {
            const pos = JSON.parse(round.position);
            parsedPositions.push(pos);
            // 检查位置是否有效（不是默认值或零）
            if (pos.x != null && pos.y != null && (pos.x !== 0 || pos.y !== 0)) {
              validPositionCount++;
            }
          }
        } catch (e) {
          // JSON 解析失败，视为无效位置
        }
      }
      
      // 如果有效位置少于总数的50%，或者所有节点堆叠在一起，需要自动布局
      if (validPositionCount < rounds.length * 0.5) {
        return true;
      }
      
      // 检查是否所有节点都堆叠在一起（坐标太接近）
      if (parsedPositions.length > 1) {
        const firstPos = parsedPositions[0];
        let allStacked = parsedPositions.every(pos => {
          const dx = Math.abs((pos.x || 0) - (firstPos.x || 0));
          const dy = Math.abs((pos.y || 0) - (firstPos.y || 0));
          return dx < 50 && dy < 50; // 距离小于50px视为堆叠
        });
        
        if (allStacked) {
          return true;
        }
      }
      
      return false;
    },
    
    /**
     * 截断节点详情文本以适应节点宽度
     * @param {Object} detail - 详情对象
     * @param {Number} nodeWidth - 节点宽度
     * @returns {String} 截断后的文本
     */
    getTruncatedText(detail, nodeWidth = 280) {
      const fullText = `${detail.key}: ${detail.value}`;
      const maxChars = Math.floor(nodeWidth / 8); // 根据节点宽度动态计算最大字符数
      
      if (fullText.length <= maxChars) {
        return fullText;
      }
      
      return fullText.substring(0, maxChars - 3) + '...';
    },
    
    /**
     * 应用自动布局算法（层次布局）
     * 根据父子关系自动计算节点位置，让工作流展开显示
     */
    applyAutoLayout() {
      if (!this.nodes || this.nodes.length === 0) return;
      
      // 布局配置
      const config = {
        startX: 400,           // 起始X坐标（第一轮节点的X位置，与开始节点对齐）
        startY: 180,           // 起始Y坐标（第一轮节点的Y位置）
        horizontalSpacing: 350, // 同一层级节点之间的水平间距
        verticalSpacing: 250,   // 不同层级之间的垂直间距
        nodeWidth: 300,         // 节点宽度
        nodeHeight: 200         // 节点高度
      };
      
      // 找到根节点（第一轮节点）
      const rootNode = this.nodes.find(n => n.index === 1);
      if (!rootNode) return;
      
      // 使用广度优先遍历（BFS）计算每个层级的节点
      const levels = []; // 存储每个层级的节点
      const visited = new Set();
      const queue = [{ node: rootNode, level: 0 }];
      
      while (queue.length > 0) {
        const { node, level } = queue.shift();
        
        if (visited.has(node.id)) continue;
        visited.add(node.id);
        
        // 确保该层级的数组存在
        if (!levels[level]) {
          levels[level] = [];
        }
        levels[level].push(node);
        
        // 将子节点加入队列
        if (node.children && node.children.length > 0) {
          node.children.forEach(childId => {
            const childNode = this.nodes.find(n => n.id === childId);
            if (childNode && !visited.has(childId)) {
              queue.push({ node: childNode, level: level + 1 });
            }
          });
        }
      }
      
      // 计算每个层级的总宽度并居中布局
      levels.forEach((levelNodes, levelIndex) => {
        const levelWidth = (levelNodes.length - 1) * config.horizontalSpacing;
        const levelStartX = config.startX - levelWidth / 2;
        const y = config.startY + levelIndex * config.verticalSpacing;
        
        levelNodes.forEach((node, nodeIndex) => {
          node.x = levelStartX + nodeIndex * config.horizontalSpacing;
          node.y = y;
          
          // 确保节点尺寸合理
          if (!node.width || node.width < 100) {
            node.width = config.nodeWidth;
          }
          if (!node.height || node.height < 100) {
            node.height = config.nodeHeight;
          }
        });
      });
      
      // 如果有孤立节点（没有被访问到），放在最后
      this.nodes.forEach((node, index) => {
        if (!visited.has(node.id)) {
          node.x = config.startX + (index % 3) * config.horizontalSpacing;
          node.y = config.startY + (levels.length + Math.floor(index / 3)) * config.verticalSpacing;
          node.width = config.nodeWidth;
          node.height = config.nodeHeight;
        }
      });
      
      console.log('Auto layout applied:', {
        totalNodes: this.nodes.length,
        levels: levels.length,
        nodesPerLevel: levels.map(l => l.length)
      });
    },

    // ========== 简化版相关方法 ==========
    
    /**
     * 切换简化版/复杂版模式
     */
    handleModeChange(value) {
      this.isSimplifiedMode = value;
      // 切换模式时，确保数据同步
      if (value) {
        // 切换到简化版：确保选中第一个节点
        if (this.nodes.length > 0) {
          const firstNode = this.nodes.find(n => n.index === 1) || this.nodes[0];
          this.selectedNodeId = firstNode.id;
          this.currentRound = firstNode.index;
          this.syncNodeToLeftConfig();
        }
      } else {
        // 切换到复杂版：同步节点数据到Vue Flow
        this.$nextTick(() => {
          if (!this.vueFlowReady) {
            this.executeAfterDataLoad();
          } else {
            this.syncToVueFlow();
          }
        });
      }
    },

    /**
     * 简化版：选择节点
     */
    handleSimplifiedNodeSelect(node) {
      this.selectedNodeId = node.id;
      this.currentRound = node.index;
      this.syncNodeToLeftConfig();
      this.forceUpdateParams++;
    },

    /**
     * 简化版：更新节点数据
     */
    handleSimplifiedNodeUpdate({ node, field, value }) {
      if (!node.data) {
        node.data = {};
      }
      
      // 处理时间类型切换：参考复杂版的逻辑，但只在第一轮时处理
      if (field === 'timeType' && node.index === 1) {
        // 先保存旧值（在更新之前）
        const oldTimeType = this.strategyForm.timeType || node.data.timeType;
        const newTimeType = value;
        
        // 先更新策略级别的时间类型（第一轮的时间类型决定整个策略的时间类型）
        this.strategyForm.timeType = newTimeType;
        // 然后更新节点的时间类型
        node.data[field] = newTimeType;
        
        // 如果从 interval_f 改回 fixed，清理间隔时间相关字段（参考复杂版逻辑）
        if (oldTimeType === 'interval_f' && newTimeType === 'fixed') {
          // 清理策略级别的间隔时间字段
          this.strategyForm.startTimeList = '';
          this.strategyForm.invalidStartTime = '';
          this.strategyForm.invalidEndTime = '';
          this.strategyForm.invalidDelayCall = false;
          // 清空策略级别的开始时间（用于固定时间类型）
          this.strategyForm.startTime = '';
          this.strategyForm.endTime = '';
          
          // 清理第一轮节点的时间字段
          if (node.data) {
            node.data.startTime = '';
            node.data.endTime = '';
            node.data.timeType = 'fixed';
            // 清理间隔时间相关的节点字段
            node.data.invalidStartTime = '';
            node.data.invalidEndTime = '';
          }
        }
        // 如果从 fixed 改回 interval_f，清理固定时间相关字段（参考复杂版逻辑）
        else if (oldTimeType === 'fixed' && newTimeType === 'interval_f') {
          // 清空策略级别的开始时间和结束时间（用于固定时间类型）
          this.strategyForm.startTime = '';
          this.strategyForm.endTime = '';
          
          // 清理第一轮节点的固定时间字段
          if (node.data) {
            node.data.startTime = '';
            node.data.endTime = '';
            node.data.timeType = 'interval_f';
          }
        }
        
        // 更新所有其他轮次的时间类型（第一轮的时间类型决定整个策略的时间类型）
        this.nodes.forEach(n => {
          if (n.index > 1 && n.data) {
            n.data.timeType = newTimeType;
            // 清理其他轮次的时间字段
            if (oldTimeType === 'interval_f' && newTimeType === 'fixed') {
              n.data.startTime = '';
              n.data.endTime = '';
              n.data.invalidStartTime = '';
              n.data.invalidEndTime = '';
            } else if (oldTimeType === 'fixed' && newTimeType === 'interval_f') {
              n.data.startTime = '';
              n.data.endTime = '';
            }
          }
        });
      } else if (field === 'sameNumberNotSimultaneous' && node.index === 1) {
        // 号码打散：第一轮改变后，其他轮次自动跟随
        const newValue = value;
        node.data[field] = newValue;
        // 更新策略级别的号码打散
        this.strategyForm.sameNumberNotSimultaneous = newValue;
        // 更新所有其他轮次的号码打散
        this.nodes.forEach(n => {
          if (n.index > 1 && n.data) {
            n.data.sameNumberNotSimultaneous = newValue;
          }
        });
        
        // 等待 DOM 更新完成后再进行其他操作，避免组件卸载时的空引用错误
        this.$nextTick(() => {
          // 再次等待，确保表格列已经完全更新
          this.$nextTick(() => {
            this.updateSelectedNodeDetails();
            this.syncToVueFlow();
          });
        });
      } else {
        // 非时间类型字段，或非第一轮的时间类型，直接更新
        node.data[field] = value;
        
        // 同步到strategyForm（如果当前选中的是这个节点）
        if (node.id === this.selectedNodeId) {
          this.strategyForm[field] = value;
          // 更新节点详情显示
          this.updateSelectedNodeDetails();
        }
        
        // 如果时间字段变化，触发时间间隔校验
        if (field === 'startTime' || field === 'endTime') {
          this.$nextTick(() => {
            this.checkRoundIntervalTime();
            this.syncToVueFlow();
          });
        } else {
          // 同步到Vue Flow（确保复杂版也能看到更新）
          this.$nextTick(() => {
            this.syncToVueFlow();
          });
        }
      }
    },

    /**
     * 简化版：添加轮次
     */
    handleSimplifiedAddRound() {
      // 找到最后一个节点作为父节点
      const lastNode = this.nodes[this.nodes.length - 1];
      if (lastNode) {
        this.addChildNode(lastNode);
      } else {
        // 如果没有节点，创建第一个节点
        const firstNode = this.nodes.find(n => n.index === 1);
        if (firstNode) {
          this.addChildNode(firstNode);
        }
      }
    },

    /**
     * 简化版：删除轮次
     */
    handleSimplifiedDeleteRound(node) {
      if (node.index === 1) {
        this.$message.warning('不能删除第一轮');
        return;
      }
      this.$confirm('确定要删除这个轮次吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        // 直接调用 deleteNode 方法，传入 skipConfirm=true 跳过确认弹框（因为已经确认过了）
        this.deleteNode(node, true);
      }).catch(() => {
        // 取消删除
      });
    },

    /**
     * 简化版：策略表单字段变化
     */
    handleSimplifiedStrategyFormChange({ field, value }) {
      // 直接更新 strategyForm 的字段
      this.strategyForm[field] = value;
      
      // 如果是间隔时间相关的字段，需要同步到所有节点
      if (field === 'startTimeList' || field === 'startTime' || 
          field === 'invalidStartTime' || field === 'invalidEndTime' || 
          field === 'invalidDelayCall') {
        // 间隔时间类型的字段是策略级别的，不需要同步到节点
        // 但需要确保数据一致性
      }
    },

    /**
     * 简化版：选择范围变化
     * 在简化版中，point 字段只包含通过下拉框选择的轮次，不包含父节点
     * 连接方向：从选择的轮次（sourceNode）连接到当前节点（targetNode）
     */
    handleSimplifiedPointChange({ node, point }) {
      // 简化版：完全根据 point 选择来创建连接
      // 先清除指向该节点的所有连接（包括红线和父子关系）
      this.customConnections = this.customConnections.filter(conn => conn.to !== node.id);
      
      // 清除所有指向该节点的父子关系
      this.nodes.forEach(n => {
        if (n.children && n.children.includes(node.id)) {
          n.children = n.children.filter(childId => childId !== node.id);
        }
      });
      
      if (!point || point === 'ALL') {
        // 如果选择的是 ALL，point 设置为 'ALL'，不创建任何连接
        node.point = 'ALL';
        if (node.data) {
          node.data.point = 'ALL';
        }
      } else {
        // 解析 point 字段，创建对应的连接
        // 连接方向：从 sourceNode（选择的轮次）连接到 targetNode（当前节点）
        const pointParts = point.split(',').filter(p => p && p.trim() && p !== 'ALL');
        
        // 第一个选择的轮次作为父节点（创建父子关系）
        let firstSourceIdentity = null;
        if (pointParts.length > 0) {
          firstSourceIdentity = pointParts[0];
          const firstSourceNode = this.nodes.find(n => n.identity === firstSourceIdentity);
          if (firstSourceNode && firstSourceNode.id !== node.id) {
            // 建立父子关系
            if (!firstSourceNode.children) {
              firstSourceNode.children = [];
            }
            if (!firstSourceNode.children.includes(node.id)) {
              firstSourceNode.children.push(node.id);
            }
          }
        }
        
        // 除了第一个轮次（已建立父子关系）外，其他选择的轮次都创建红线连接
        pointParts.forEach((identity, index) => {
          // 跳过第一个轮次，因为它已经通过父子关系建立了连接
          if (index === 0) {
            return;
          }
          const sourceNode = this.nodes.find(n => n.identity === identity);
          if (sourceNode && sourceNode.id !== node.id) {
            // 从 sourceNode 连接到 node（当前节点）
            this.createRedLineConnection(sourceNode, node);
          }
        });
        
        // 更新节点的 point 字段
        node.point = point;
        if (node.data) {
          node.data.point = point;
        }
      }
      
      // 同步到 Vue Flow
      this.$nextTick(() => {
        this.syncToVueFlow();
      });
    },

    /**
     * 简化版：切换到复杂版查看
     */
    handleViewComplex() {
      this.isSimplifiedMode = false;
      // 确保Vue Flow已初始化
      this.$nextTick(() => {
        if (!this.vueFlowReady) {
          this.executeAfterDataLoad();
        } else {
          this.syncToVueFlow();
        }
      });
    },
  },
};
