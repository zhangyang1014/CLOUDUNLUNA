<template>
  <el-dialog
    :title="title"
    v-model="show"
    width="90%"
    :modal-class="`strategy-dialog ${show ? 'show' : ''}`"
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
          class="strategy-form"
        >
          <el-form-item label="项目名称:" required>
            <el-select
              v-model="strategyForm.projectName"
              :disabled="type === 'view'"
              placeholder="请选择项目名称"
              @change="projectChange"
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
              @change="typeChange"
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
          <el-form-item label="线路:" v-if="isAdmin" required>
            <el-select
              v-model="strategyForm.line"
              placeholder="请选择线路"
              style="width: 200px"
              :disabled="type === 'view'"
            >
              <el-option
                :label="item.lineName"
                :value="item.line"
                v-for="(item, index) in lineList"
                :key="index"
              ></el-option>
            </el-select>
          </el-form-item>
        </el-form>
        <el-popover class="item" effect="dark" content="Top Left 提示文字" placement="top-start">
          <div class="header-actions">
            提示：建议机器人和IVR触达方式两轮需要间隔5分钟或以上
          </div>
          <!-- <el-button>上左</el-button> -->
          <template #reference>
            <el-icon style="color: red"><Warning /></el-icon>
            </template>
        </el-popover>
        <!-- 简化版/复杂版切换 -->
        <div class="mode-switch">
          <span style="margin-right: 10px;">简化版</span>
          <el-switch
            v-model="isSimplifiedMode"
            :active-value="true"
            :inactive-value="false"
            @change="handleModeChange"
          />
          <!-- <span style="margin-left: 10px;">复杂版</span> -->
        </div>
      </div>

      <div class="main-content">
        <!-- 简化版配置界面 -->
        <div v-if="isSimplifiedMode" class="simplified-config">
          <SimplifiedStrategyConfig
            :nodes="nodes"
            :strategy-form="strategyForm"
            :type="type"
            :label-list="labelList"
            :params-list="paramsList"
            :node-validation-errors="nodeValidationErrors"
            :robot-list="robotList"
            :ivr-list="ivrList"
            :waba-list="wabaList"
            :phone-list="phoneList"
            :methods-list="methodsList"
            :time-list="timeList"
            :start-time-list="startTimeList"
            :current-round="currentRound"
            :selected-node-id="selectedNodeId"
            :custom-connections="customConnections"
            @node-select="handleSimplifiedNodeSelect"
            @node-update="handleSimplifiedNodeUpdate"
            @add-round="handleSimplifiedAddRound"
            @delete-round="handleSimplifiedDeleteRound"
            @point-change="handleSimplifiedPointChange"
            @view-complex="handleViewComplex"
            @set-params="setParams"
            @strategy-form-change="handleSimplifiedStrategyFormChange"
          />
        </div>
        <!-- 复杂版配置界面 -->
        <template v-else>
        <!-- 左侧配置面板 -->
        <div class="config-panel">
          <div class="config-section">
            <h3></h3>
            <div class="config-item" v-if="type != 'add'">
              <div class="label">轮次id</div>
              <el-input
                style="width: 200px"
                disabled
                v-model="strategyForm.roundId"
              ></el-input>
            </div>
            <div class="config-item" required>
              <label> <i>*</i>Luna标签 </label>
              <el-select
                v-model="strategyForm.lunaLabel"
                style="width: 200px"
                :disabled="type === 'view' || currentRound === 1"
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
                icon="Setting"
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
              <label><i>*</i>触达方式:</label>
              <el-select
                v-model="strategyForm.method"
                style="width: 140px"
                :disabled="type === 'view'"
                @change="changeMethods"
              >
                <el-option
                  :label="item.label"
                  :value="item.value"
                  v-for="(item, index) in methodsList"
                  :key="index"
                  
                ></el-option>
              </el-select>
            </div>
            <div class="config-item">
              <label
                ><i v-if="strategyForm.method === '机器人'">*</i
                >机器人名称:</label
              >
              <el-select
                :required="strategyForm.method === '机器人'"
                v-model="strategyForm.robotName"
                filterable
                style="width: 140px"
                :disabled="type === 'view' || !strategyForm.projectName"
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
            <div class="config-item" v-if="strategyForm.method === 'ivr'">
              <label
                ><i v-if="strategyForm.method === 'ivr'">*</i
                >话术名称:</label
              >
              <div >
                <el-tooltip
                  :content="getIvrNameById(strategyForm.ivrTmplId)"
                  placement="top"
                  :disabled="!getIvrNameById(strategyForm.ivrTmplId)"
                >
                  <el-select
                    :required="strategyForm.method === 'ivr'"
                    v-model="strategyForm.ivrTmplId"
                    filterable
                    placeholder="请选择"
                    class="ivr-select"
                    style="width: 140px"
                    popper-class="ivr-select-dropdown"
                    :disabled="type === 'view' || !strategyForm.projectName"
                  >
                    <el-option
                      :label="item.name"
                      :value="item.id"
                      v-for="(item, index) in ivrList"
                      :key="index"
                    >
                      <el-tooltip 
                        :content="item.name" 
                        placement="top" 
                        :show-after="0"
                        :hide-after="0"
                      >
                        <span style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;">
                          {{ item.name }}
                        </span>
                      </el-tooltip>
                    </el-option>
                  </el-select>
                </el-tooltip>
              </div>
            </div>
            <div class="config-item" v-if="strategyForm.method === 'whatapps'">
              <label
                ><i>*</i
                >话术:</label
              >
              <div >
                <el-tooltip
                  :content="getWabaName()"
                  placement="top"
                  :disabled="!getWabaName()"
                >
                  <el-select
                    :required="strategyForm.method === 'whatapps'"
                    v-model="strategyForm.waba"
                    filterable
                    placeholder="请选择"
                    class="ivr-select"
                    style="width: 140px"
                    popper-class="ivr-select-dropdown"
                    :disabled="type === 'view' || !strategyForm.projectName"
                    value-key="templateName"
                  >
                    <el-option
                      :label="item.templateName"
                      :value="item"
                      v-for="(item, index) in wabaList"
                      :key="index"
                    >
                      <el-tooltip 
                        :content="item.templateName" 
                        placement="top" 
                        :show-after="0"
                        :hide-after="0"
                      >
                        <span style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;">
                          {{ item.templateName }}
                        </span>
                      </el-tooltip>
                    </el-option>
                  </el-select>
                </el-tooltip>
              </div>
            </div>
            <div class="config-item" v-if="strategyForm.method === 'ivr'">
              <el-checkbox
                v-model="strategyForm.dispose"
                :disabled="type === 'view'"
                true-label="ROS"
                false-label="NONE"
                >是否识别语音信箱</el-checkbox
              >
            </div>
          </div>

          <div class="config-section">
            <h3>触达时间</h3>
            <div class="config-item">
              <label><i>*</i>时间类型:</label>
              <el-select
                v-model="strategyForm.timeType"
                style="width: 140px"
                @change="handleTimeTypeChange"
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
                <label><i>*</i>开始时间:</label>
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
                <label><i>*</i>间隔时间:</label>
                <div class="config-item" style="width: auto">
                  <el-input
                    v-model="strategyForm.startTime"
                    type="number"
                    :precision="0"
                    :step="1"
                    style="width: 120px"
                    :disabled="type === 'view'"
                    @blur="onNumberBlur('startTime')"
                    @input="validatePositiveNumber('startTime', $event)"
                    controls-position="right"
                    size="small"
                  ></el-input>
                  <span class="unit-label">分钟</span>
                </div>
              </div>
              <div class="config-item">
                <label><i>*</i>有效时段</label>
                <div class="config-item">
                  <el-time-picker
                    v-model="strategyForm.invalidStartTime"
                    value-format="HH:mm:ss"
                    class="invalidTime"
                    style="width: 50%;"
                    :disabled="type === 'view'"
                    format="HH:mm"
                  >
                  </el-time-picker>
                  ~
                  <el-time-picker
                    value-format="HH:mm:ss"
                    class="invalidTime"
                    style="width: 50%"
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
                  ><i>*</i>有效时间之后推送案件延迟第二天呼</el-checkbox
                >
              </div>
            </div>
            <div v-else>
              <div class="config-item">
                <label><i>*</i>开始时间:</label>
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
                <label><i>*</i>结束时间:</label>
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
            v-if="!['whatapps', 'sms'].includes(strategyForm.method)"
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
                  @blur="onNumberBlur('interval')"
                  @input="validatePositiveNumber('interval', $event)"
                  controls-position="right"
                  size="small"
                ></el-input>
                <span class="unit-label">分钟</span>
                <el-tooltip placement="top">
                  <template #content>
                    <div>重拨间隔为外呼未接时重拨间隔的时间</div>
                  </template>
                  <el-icon><Question /></el-icon>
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
                  @blur="onNumberBlur('maxCount')"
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
                @change="handleSameNumberNotSimultaneousChange"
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
          <StrategyFlowGraph
            :nodes="nodes"
            :vue-flow-nodes="vueFlowNodes"
            :vue-flow-edges="vueFlowEdges"
            :vue-flow-ready="vueFlowReady"
            :selected-node-id="selectedNodeId"
            :time-axis-selected-node-ids="timeAxisSelectedNodeIds"
            :readonly="type === 'view'"
            :can-add-new-round="canAddNewRound"
            :show-time-axis="showTimeAxis"
            :show-minimap="showMiniMap"
            @node-click="onVueFlowNodeClick"
            @node-drag-start="onVueFlowNodeDragStart"
            @node-drag-stop="onVueFlowNodeDragStop"
            @connect="onVueFlowConnect"
            @edges-delete="onVueFlowEdgeRemove"
            @edge-click="onVueFlowEdgeClick"
            @nodes-change="onVueFlowNodesChange"
            @node-copy="handleNodeCopy"
            @node-delete="handleNodeDelete"
            @node-connect="handleNodeConnect"
            @node-add-child="handleNodeAddChild"
            @time-axis-node-click="handleTimeAxisNodeClick"
            @toggle-time-axis="toggleTimeAxis"
            @toggle-minimap="toggleMiniMap"
            @update:nodes="vueFlowNodes = $event"
            @update:edges="vueFlowEdges = $event"
          />
        </div>
        </template>
      </div>
    </div>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleClose" :disabled="loading">
          {{ type === "view" ? "关闭" : "取消" }}
        </el-button>
        <el-button
          type="primary"
          v-if="type === 'add' || status === 'DRAT'"
          @click="saveStrategy('draft')"
          :disabled="loading"
          :loading="loading"
        >
          {{ "存为草稿" }}
        </el-button>
        <el-button
          type="primary"
          @click="saveStrategy('confirm')"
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
import componentLogic from "./strategy/strategy.js";
import StrategyFlowGraph from './strategy/StrategyFlowGraph.vue';
import SimplifiedStrategyConfig from './strategy/SimplifiedStrategyConfig.vue';

export default {
  ...componentLogic,
  components: {
    ...componentLogic.components,
    StrategyFlowGraph,
    SimplifiedStrategyConfig
  },
};
</script>
  
<style lang="scss">
@import "./strategy/strategy.scss";
</style>
