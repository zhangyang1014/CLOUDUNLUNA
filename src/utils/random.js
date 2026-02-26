export function generateRandomHexString() {
  let result = '';
  // 十六进制字符集
  const hexChars = '0123456789abcdef';
  
  // 生成32位字符
  for (let i = 0; i < 32; i++) {
      // 随机从字符集中选择一个字符
      const randomIndex = Math.floor(Math.random() * hexChars.length);
      result += hexChars[randomIndex];
  }
  
  return result;
}

// 另一种基于UUID的实现方式
export function generateFromUUID() {
  // 生成标准UUID后移除连字符
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
      .replace(/[xy]/g, function(c) {
          const r = Math.random() * 16 | 0;
          const v = c === 'x' ? r : (r & 0x3 | 0x8);
          return v.toString(16);
      })
      .replace(/-/g, '');
}