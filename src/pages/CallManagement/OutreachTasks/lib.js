import Request from '@/http/'
import API from '@/http/api'
import taskOpions from '@/options/task';
import { decimalToPercentage } from '@/utils/numberUtils'
function moveBlankControlToEnd(arr) {
  // 检查输入是否为数组
  if (!Array.isArray(arr)) {
    throw new Error('输入必须是一个数组');
  }
  // 分离"空白对照"和其他元素
  const nonBlankControl = [];
  const blankControls = [];

  for (const item of arr) {
    // 判断元素是否为"空白对照"字符串
    if (item === "空白对照") {
      blankControls.push(item);
    } else {
      nonBlankControl.push(item);
    }
  }

  // 合并两个数组，"空白对照"放在后面
  return [...nonBlankControl, ...blankControls];
}
// 获取触达任务列表
export async function getList(data) {
  const res = await Request.getData('post', `${API.task.list}`, data)
  if (res?.data) {
    res.data.content.forEach(item => {
      item.typeLabel = taskOpions.typeList.find(value => value.value === item.type)?.label
      item.calledRatioByPersonLabel = decimalToPercentage(item.calledRatioByPerson)
      item.calledRatioByNumberLabel = decimalToPercentage(item.calledRatioByNumber)
      item.uploadTypeLabel = taskOpions.uploadMethodList.find(value => value.value === item.uploadType).label
      // item.groupLabel = item.taskGroups.map(item.paramDetails)
      // 提取所有paramDetails的name
      const paramNames = [];
      // 提取所有details的strategyName
      const strategyNames = [];
      item.taskGroups.forEach(item => {
        // 处理paramDetails
        if (item.paramDetails && Array.isArray(item.paramDetails)) {
          item.paramDetails.forEach(param => {
            if (param.value) {
              paramNames.push(param.value);
            }
          });
        } else {
          // ;
        }

        // 处理details
        if (item.details && Array.isArray(item.details)) {
          item.details.forEach(detail => {
            if (detail.strategyName !== null && +detail.rate > 0) { // 排除null值
              strategyNames.push(detail.strategyName + ` ${detail.rate * 100}%`);
            }
            if (detail.strategyId == '-1' && detail.rate != 0) {
              strategyNames.push('空白对照' + ` ${detail.rate * 100}%`)
            }
          });
        }
      });
      if (paramNames.length) {
        paramNames.push('other')
      }
      console.log(strategyNames, 'item.strategyNames');
      const list = moveBlankControlToEnd(strategyNames)
      // console.log(list, 'list');

      item.paramNames = [...new Set(paramNames)].join(',')
      item.strategyNames = [...new Set(list)].join('\n｜\n')
    })
  }
  return res
}
// 获取参数列表
export async function getParamsList(data) {
  const res = await Request.getData('post', `${API.params.list}?type=${data.type}`, data)
  return res
}
// 更新参数
export async function updateParams(data) {
  const res = await Request.getData('post', `${API.params.edit}`, data)
  return res
}
// 新增参数
export async function addParams(data) {
  const res = await Request.getData('post', `${API.params.add}`, data)
  return res
}
// 新增获取策略列表
export async function getStrategyList(data) {
  const res = await Request.getData('get', `${API.task.strategy}`, data)
  return res
}
// 新增触达任务
export async function addTask(data) {
  const res = await Request.getData('post', `${API.task.add}`, data)
  return res
}
// 删除触达任务
export async function delTask(data) {
  const res = await Request.getData('get', `${API.task.del}`, data)
  return res
}
// 复制触达任务
export async function copyTask(data) {
  const res = await Request.getData('get', `${API.task.copy}`, data)
  return res
}
// 获取任务详情
export async function getTaskDetail(data) {
  const res = await Request.getData('get', `${API.task.detail}`, data)
  return res
}
// 获取甲方列表
export async function getTenantList() {
  const res = await Request.getData('get', `${API.tenant.list}`)
  return res
}
// 批量修改参数
export async function batchUpload(data) {
  const res = await Request.getData('post', `${API.params.batchEdit}`, data)
  return res
}
