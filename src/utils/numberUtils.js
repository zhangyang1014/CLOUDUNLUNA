/**
 * 数字工具类
 */

/**
 * 将小数转换为百分比格式，保留两位小数
 * @param {number|string} decimal - 小数（0-1之间）
 * @param {number} decimals - 保留小数位数，默认为2
 * @returns {string} 百分比字符串，如 "25.50%"
 */
export function decimalToPercentage(decimal, decimals = 2) {
  if (decimal === null || decimal === undefined || decimal === '') {
    return '0.00%'
  }
  
  const num = typeof decimal === 'string' ? parseFloat(decimal) : decimal
  
  if (isNaN(num)) {
    console.warn('Invalid decimal value:', decimal)
    return '0.00%'
  }
  
  // 确保小数在0-1之间
  const clampedDecimal = Math.max(0, Math.min(1, num))
  
  // 转换为百分比并保留指定小数位
  const percentage = (clampedDecimal * 100).toFixed(decimals)
  
  return `${percentage}%`
}

/**
 * 将百分比字符串转换为小数
 * @param {string} percentage - 百分比字符串，如 "25.50%"
 * @returns {number} 小数（0-1之间）
 */
export function percentageToDecimal(percentage) {
  if (!percentage || typeof percentage !== 'string') {
    return 0
  }
  
  // 移除百分号并转换为数字
  const num = parseFloat(percentage.replace('%', ''))
  
  if (isNaN(num)) {
    console.warn('Invalid percentage value:', percentage)
    return 0
  }
  
  // 转换为小数
  return num / 100
}

/**
 * 格式化数字，添加千分位分隔符
 * @param {number|string} num - 数字
 * @param {number} decimals - 保留小数位数，默认为0
 * @returns {string} 格式化后的数字字符串
 */
export function formatNumber(num, decimals = 0) {
  if (num === null || num === undefined || num === '') {
    return '0'
  }
  
  const number = typeof num === 'string' ? parseFloat(num) : num
  
  if (isNaN(number)) {
    console.warn('Invalid number value:', num)
    return '0'
  }
  
  return number.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

/**
 * 格式化货币
 * @param {number|string} amount - 金额
 * @param {string} currency - 货币符号，默认为 '¥'
 * @param {number} decimals - 保留小数位数，默认为2
 * @returns {string} 格式化后的货币字符串
 */
export function formatCurrency(amount, currency = '¥', decimals = 2) {
  if (amount === null || amount === undefined || amount === '') {
    return `${currency}0.00`
  }
  
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  
  if (isNaN(num)) {
    console.warn('Invalid amount value:', amount)
    return `${currency}0.00`
  }
  
  const formatted = num.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
  
  return `${currency}${formatted}`
}

// 默认导出常用方法
export default {
  decimalToPercentage,
  percentageToDecimal,
  formatNumber,
  formatCurrency
}

