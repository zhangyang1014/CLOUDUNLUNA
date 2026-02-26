/**
 * Vue Flow 数据适配器 (Vue 3)
 * 用于在 Vue Flow 格式和现有数据格式之间转换
 */

import { MarkerType } from '@vue-flow/core';

/**
 * 将现有节点数据转换为 Vue Flow 节点格式
 * @param {Array} nodes - 现有节点数组
 * @returns {Array} Vue Flow 节点数组
 */
export function convertToVueFlowNodes(nodes) {
  return nodes.map((node, index) => ({
    id: String(node.id),
    type: 'strategy', // 使用自定义节点类型
    position: {
      x: node.x || 360,
      y: node.y || 120
    },
    data: {
      ...node.data,
      details: node.details || [],
      index: node.index || 1,
      identity: node.identity,
      point: node.point,
      children: node.children || [],
      width: node.width || 280,
      height: node.height || 160,
      uuid: node.uuid // 保留uuid字段
    },
    // Vue Flow 特定属性
    draggable: true,
    selectable: true,
    connectable: true
  }));
}

/**
 * 将 Vue Flow 节点转换回现有格式
 * @param {Array} vueFlowNodes - Vue Flow 节点数组
 * @returns {Array} 现有格式节点数组
 */
export function convertFromVueFlowNodes(vueFlowNodes) {
  return vueFlowNodes.map(node => {
    // 确保 data 对象完整保留，特别是 paramsList
    const nodeData = node.data || {};
    return {
      id: Number(node.id),
      x: node.position.x,
      y: node.position.y,
      width: nodeData.width || 280,
      height: nodeData.height || 160,
      index: nodeData.index || 1,
      details: nodeData.details || [],
      children: nodeData.children || [],
      identity: nodeData.identity,
      point: nodeData.point,
      uuid: nodeData.uuid, // 恢复uuid字段
      // 完整保留 data 对象，确保 paramsList 等字段不丢失
      data: {
        ...nodeData,
        // 特别保护 paramsList，确保它被正确保留
        paramsList: nodeData.paramsList || []
      }
    };
  });
}

/**
 * 将现有连接关系转换为 Vue Flow 边格式
 * @param {Array} nodes - 节点数组
 * @param {Array} customConnections - 自定义连接数组
 * @returns {Array} Vue Flow 边数组
 */
export function convertToVueFlowEdges(nodes, customConnections = []) {
  const edges = [];
  let edgeId = 0;

  // 1. 转换父子关系连接（普通黑线）
  nodes.forEach(node => {
    if (node.children && node.children.length > 0) {
      node.children.forEach(childId => {
        edges.push({
          id: `edge-${edgeId++}`,
          source: String(node.id),
          target: String(childId),
          type: 'straight', // 使用平滑步进曲线，更优雅
          animated: true, // 启用流动动画
          style: {
            stroke: '#1890ff',
            strokeWidth: 2
          },
          markerEnd: MarkerType.ArrowClosed
        });
      });
    }
  });

  // 2. 转换自定义连接（蓝线，虚线样式）
  customConnections.forEach(conn => {
    const edgeCustomId = `edge-custom-${edgeId++}`;
    edges.push({
      id: edgeCustomId,
      source: String(conn.from),
      target: String(conn.to),
      type: 'straight', // 使用平滑步进曲线，更优雅
      animated: true, // 启用流动动画
      style: {
        stroke: '#1890ff', // 统一使用蓝色
        strokeWidth: 2,
        strokeDasharray: '5,5' // 虚线样式区分自定义连接
      },
      markerEnd: MarkerType.ArrowClosed,
      data: {
        isCustom: true, // 标记为自定义连接
        edgeId: edgeCustomId
      }
    });
  });

  return edges;
}

/**
 * 从 Vue Flow 边数组提取连接关系
 * @param {Array} edges - Vue Flow 边数组
 * @param {Array} nodes - 节点数组
 * @returns {Object} { parentChildRelations, customConnections }
 */
export function extractConnectionsFromEdges(edges, nodes) {
  const parentChildRelations = {};
  const customConnections = [];

  edges.forEach(edge => {
    if (edge.data && edge.data.isCustom) {
      // 自定义连接（红线）
      const sourceNode = nodes.find(n => String(n.id) === edge.source);
      const targetNode = nodes.find(n => String(n.id) === edge.target);

      if (sourceNode && targetNode) {
        customConnections.push({
          from: Number(edge.source),
          to: Number(edge.target),
          fromNode: sourceNode,
          toNode: targetNode
        });
      }
    } else {
      // 普通父子连接
      const sourceId = Number(edge.source);
      if (!parentChildRelations[sourceId]) {
        parentChildRelations[sourceId] = [];
      }
      parentChildRelations[sourceId].push(Number(edge.target));
    }
  });

  return { parentChildRelations, customConnections };
}

/**
 * 更新节点的 children 属性
 * @param {Array} nodes - 节点数组
 * @param {Object} parentChildRelations - 父子关系对象
 */
export function updateNodeChildren(nodes, parentChildRelations) {
  nodes.forEach(node => {
    const nodeId = Number(node.id);
    node.children = parentChildRelations[nodeId] || [];
    if (node.data) {
      node.data.children = node.children;
    }
  });
}

/**
 * 计算开始节点的连接边
 * @param {Array} nodes - 节点数组
 * @returns {Array} 开始节点的边数组
 */
export function getStartNodeEdge(nodes) {
  const mainNode = nodes.find(n => n.id === 13244 || n.data?.index === 1);
  if (!mainNode) return [];

  return [{
    id: 'edge-start',
    source: 'start-node',
    target: String(mainNode.id),
    type: 'straight', // 使用直线类型，确保垂直连接
    animated: true, // 启用流动动画
    style: {
      stroke: '#52c41a',
      strokeWidth: 3
    },
    markerEnd: MarkerType.ArrowClosed,
    // 明确指定连接点位置，确保垂直对齐
    sourceHandle: 'bottom', // 开始节点底部中心
    targetHandle: 'top' // 第一个节点顶部中心
  }];
}

/**
 * 创建开始节点
 * @param {Object} position - 开始节点位置
 * @returns {Object} Vue Flow 开始节点
 */
export function createStartNode(position = { x: 400, y: 50 }) {
  return {
    id: 'start-node',
    type: 'input', // 使用 Vue Flow 内置的输入节点类型
    position,
    data: {
      label: '开始'
    },
    style: {
      background: '#52c41a',
      color: '#fff',
      border: '2px solid #389e0d',
      borderRadius: '50%',
      width: '60px',
      height: '60px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 'bold',
      fontSize: '14px',
      padding: '0'
    },
    draggable: true, // 允许拖动开始节点
    selectable: true, // 允许选中
    connectable: true, // 允许连接，以便创建连接线
    sourcePosition: 'bottom' // 连接点在底部
  };
}

/**
 * 转换为后端格式（保持原有逻辑）
 * @param {Array} vueFlowNodes - Vue Flow 节点数组
 * @param {Object} strategyForm - 策略表单数据
 * @param {String} strategyId - 策略ID
 * @returns {Object} 后端格式数据
 */
export function convertToBackendFormat(vueFlowNodes, strategyForm, strategyId) {
  const nodes = convertFromVueFlowNodes(vueFlowNodes);

  const data = {
    callStrategyId: strategyId,
    callStrategyName: strategyForm.name,
    line: strategyForm.line,
    functionType: strategyForm.type,
    timeType: strategyForm.timeType,
    callInterval: strategyForm.sameNumberNotSimultaneous,
    authId: strategyForm.projectName,
    invalidDelayCall: strategyForm.timeType === 'interval_f' ? strategyForm.invalidDelayCall : undefined,
    invalidStartTime: strategyForm.timeType === 'interval_f' ? strategyForm.invalidStartTime : undefined,
    invalidEndTime: strategyForm.timeType === 'interval_f' ? strategyForm.invalidEndTime : undefined,
    rounds: []
  };

  data.rounds = nodes.map((item, index) => {
    return {
      round: index + 1,
      uuid: item.uuid,
      startTime: strategyForm.timeType === 'fixed' ? item.data.startTime : item.data.startTime,
      endTime: strategyForm.timeType === 'fixed' ? item.data.endTime : undefined,
      label: item.data.lunaLabel.join(','),
      robotId: item.data.robotName,
      ...(item.data.method === 'ivr' && { ivrTmplId: item.data.ivrTmplId }),
      ...(item.data.method === 'ivr' && { dispose: item.data.dispose || 'NONE' }),
      ...(item.data.method === 'whatapps' && item.data.waba && {
        language: item.data.waba.language,
        templateName: item.data.waba.templateName,
        templateContent: item.data.waba.templateContent,
        templateType: item.data.waba.templateType
      }),
      roundId: item.data.roundId,
      replayInterval: item.data.interval,
      method: item.data.method,
      maxReplayNumber: item.data.maxCount,
      ivr: item.data.method === "ivr",
      callRule: item.data.phoneType,
      position: JSON.stringify({
        x: item.x,
        y: item.y,
        width: item.width,
        height: item.height,
        index: item.index,
        identity: item.identity,
        point: cleanPointField(item.point)
      }),
      callInterval: item.data.sameNumberNotSimultaneous,
      collectionParamCheck: item.data.paramsList
        .filter((value) => value.valueLabel && (Array.isArray(value.valueLabel) ? value.valueLabel.length > 0 : value.valueLabel))
        .map((value) => {
          return {
            name: value.paramKey, // 使用paramKey字段
            value: Array.isArray(value.valueLabel) ? value.valueLabel.join(',') : value.valueLabel,
          };
        }),
      intervalTime: item.data.interval,
    };
  });

  // 处理 range 字段
  data.rounds = data.rounds.map((item, index) => {
    return {
      ...item,
      range: index === 0 ? 'ALL' : JSON.parse(item.position).point.split(",").map(round => {
        const matchItem = data.rounds.find(item => JSON.parse(item.position).identity === round);
        return matchItem ? matchItem.round : "ALL";
      }).join(',')
    }
  });

  return data;
}

/**
 * 清理 point 字段
 */
function cleanPointField(point) {
  if (!point || typeof point !== 'string') {
    return point;
  }
  let cleanPoint = point.replace(/\\?"\}$/, '');
  const parts = cleanPoint.split(',');
  const uniqueParts = [...new Set(parts)];
  return uniqueParts.join(',');
}


