/**
 * 输入框工具函数
 */

/**
 * 处理输入框空格trim - 通用方法
 * @param {Object} target - 目标对象
 * @param {string} field - 字段名
 * @param {number} index - 数组索引（可选，用于数组对象）
 */
export function trimInput(target, field, index = null) {
  if (!target || !field) return;
  
  let value;
  if (index !== null && Array.isArray(target)) {
    // 处理数组对象
    if (target[index] && target[index][field] && typeof target[index][field] === 'string') {
      value = target[index][field];
    }
  } else {
    // 处理普通对象
    if (target[field] && typeof target[field] === 'string') {
      value = target[field];
    }
  }
  
  if (value !== undefined) {
    const trimmedValue = value.trim();
    if (index !== null && Array.isArray(target)) {
      target[index][field] = trimmedValue;
    } else {
      target[field] = trimmedValue;
    }
  }
}

/**
 * 批量处理对象中的字符串字段trim
 * @param {Object} target - 目标对象
 * @param {Array<string>} fields - 需要处理的字段数组
 */
export function batchTrimInput(target, fields) {
  if (!target || !Array.isArray(fields)) return;
  
  fields.forEach(field => {
    if (target[field] && typeof target[field] === 'string') {
      target[field] = target[field].trim();
    }
  });
}

/**
 * 处理表单数据trim - 专门用于表单
 * @param {Object} formData - 表单数据对象
 * @param {Array<string>} excludeFields - 排除的字段（可选）
 */
export function trimFormData(formData, excludeFields = []) {
  if (!formData || typeof formData !== 'object') return;
  
  Object.keys(formData).forEach(key => {
    if (!excludeFields.includes(key) && 
        formData[key] && 
        typeof formData[key] === 'string') {
      formData[key] = formData[key].trim();
    }
  });
}
