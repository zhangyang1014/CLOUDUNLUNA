/**
 * 日期工具类
 */

import moment from 'moment-timezone'
import envConfig from '@/config/env'

/**
 * 获取配置的时区，默认为 America/Mexico_City
 * @returns {string} 时区字符串
 */
console.log(process.env.VUE_APP_TIMEZONE, 'process.env.VUE_APP_TIMEZONE');

function getTimezone() {
  return process.env.VUE_APP_TIMEZONE || 'America/Mexico_City'
}

/**
 * 将时间戳转换为指定时区的日期字符串
 * @param {number|string} timestamp - 时间戳（毫秒或秒）
 * @param {string} format - 日期格式，默认为 'YYYY-MM-DD HH:mm:ss'
 * @param {string} timezone - 时区，如果不提供则使用环境配置的时区
 * @returns {string} 格式化后的日期字符串
 */
export function timestampToDate(timestamp, format = 'YYYY-MM-DD HH:mm:ss', timezone = null) {
  if (!timestamp) return ''
  
  // 处理时间戳，如果是秒级时间戳则转换为毫秒
  const ts = typeof timestamp === 'string' ? parseInt(timestamp) : timestamp
  const milliseconds = ts < 10000000000 ? ts * 1000 : ts
  
  // 获取时区，优先使用传入的时区，否则使用环境配置的时区
  const tz = timezone || getTimezone()
  
  // 使用 moment-timezone 进行时区转换
  return moment(milliseconds).tz(tz).format(format)
}

/**
 * 获取今天的日期
 * @param {string} format - 日期格式，默认为 'YYYY-MM-DD'
 * @param {string} timezone - 时区，如果不提供则使用环境配置的时区
 * @returns {string} 今天的日期字符串
 */
export function getToday(format = 'YYYY-MM-DD', timezone = null) {
  const tz = timezone || getTimezone()
  return moment().tz(tz).format(format)
}

/**
 * 获取今天的开始时间（00:00:00）
 * @param {string} format - 日期格式，默认为 'YYYY-MM-DD HH:mm:ss'
 * @param {string} timezone - 时区，如果不提供则使用环境配置的时区
 * @returns {string} 今天开始时间的日期字符串
 */
export function getTodayStart(format = 'YYYY-MM-DD HH:mm:ss', timezone = null) {
  const tz = timezone || getTimezone()
  return moment().tz(tz).startOf('day').format(format)
}

/**
 * 获取今天的结束时间（23:59:59）
 * @param {string} format - 日期格式，默认为 'YYYY-MM-DD HH:mm:ss'
 * @param {string} timezone - 时区，如果不提供则使用环境配置的时区
 * @returns {string} 今天结束时间的日期字符串
 */
export function getTodayEnd(format = 'YYYY-MM-DD HH:mm:ss', timezone = null) {
  const tz = timezone || getTimezone()
  return moment().tz(tz).endOf('day').format(format)
}

/**
 * 获取当前时间戳（毫秒）
 * @returns {number} 当前时间戳
 */
export function getCurrentTimestamp() {
  return Date.now()
}

/**
 * 获取当前时间戳（秒）
 * @returns {number} 当前时间戳（秒级）
 */
export function getCurrentTimestampSeconds() {
  return Math.floor(Date.now() / 1000)
}

/**
 * 将日期字符串转换为时间戳
 * @param {string} dateString - 日期字符串
 * @param {string} timezone - 时区，如果不提供则使用环境配置的时区
 * @returns {number} 时间戳（毫秒）
 */
export function dateToTimestamp(dateString, timezone = null) {
  if (!dateString) return 0
  
  const tz = timezone || getTimezone()
  
  // 如果日期字符串不包含时区信息，假设它是目标时区的时间
  const m = moment.tz(dateString, tz)
  
  if (!m.isValid()) {
    console.warn('Invalid date string:', dateString)
    return 0
  }
  
  return m.valueOf()
}

/**
 * 格式化日期对象
 * @param {Date|string|number} date - 日期对象、日期字符串或时间戳
 * @param {string} format - 日期格式，默认为 'YYYY-MM-DD HH:mm:ss'
 * @param {string} timezone - 时区，如果不提供则使用环境配置的时区
 * @returns {string} 格式化后的日期字符串
 */
export function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss', timezone = null) {
  if (!date) return ''
  
  const tz = timezone || getTimezone()
  
  // 如果已经是时间戳，直接使用
  if (typeof date === 'number' || (typeof date === 'string' && /^\d+$/.test(date))) {
    return timestampToDate(date, format, timezone)
  }
  
  // 使用 moment-timezone 处理日期
  const m = moment(date)
  
  if (!m.isValid()) {
    console.warn('Invalid date:', date)
    return ''
  }
  
  return m.tz(tz).format(format)
}

// 默认导出常用方法
export default {
  timestampToDate,
  getToday,
  getTodayStart,
  getTodayEnd,
  getCurrentTimestamp,
  getCurrentTimestampSeconds,
  dateToTimestamp,
  formatDate
}
