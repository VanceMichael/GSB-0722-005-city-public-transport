const fs = require('fs')
const path = require('path')

const VUE_COMPONENT_PATTERN = /\.vue$/
const TEMPLATE_PATTERN = /<template[\s\S]*?>([\s\S]*?)<\/template>/g
const V_BIND_PATTERN = /:([a-zA-Z-]+)\s*=\s*"([^"]*)"/g
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{3,8}$/

function findVueFiles(dir, files = []) {
  const items = fs.readdirSync(dir)
  
  for (const item of items) {
    const fullPath = path.join(dir, item)
    const stat = fs.statSync(fullPath)
    
    if (stat.isDirectory()) {
      if (item !== 'node_modules' && item !== '.git' && item !== 'dist') {
        findVueFiles(fullPath, files)
      }
    } else if (VUE_COMPONENT_PATTERN.test(item)) {
      files.push(fullPath)
    }
  }
  
  return files
}

function analyzeTemplate(template, filePath) {
  const issues = []
  let match
  
  V_BIND_PATTERN.lastIndex = 0
  while ((match = V_BIND_PATTERN.exec(template)) !== null) {
    const attributeName = match[1]
    const attributeValue = match[2]
    const fullMatch = match[0]
    const position = match.index
    
    if (HEX_COLOR_PATTERN.test(attributeValue)) {
      issues.push({
        file: filePath,
        type: 'WARNING',
        severity: 'high',
        message: `发现潜在的 Vue 模板语法错误: ${fullMatch}`,
        suggestion: `颜色值 "${attributeValue}" 是静态值，不应该使用 v-bind 绑定。
    错误写法: :${attributeName}="${attributeValue}"
    正确写法: ${attributeName}="${attributeValue}"  或  :${attributeName}="'${attributeValue}'"`,
        context: fullMatch
      })
    }
    
    if (attributeValue.includes('#') && !attributeValue.includes("'") && !attributeValue.includes('"')) {
      if (!/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(attributeValue) && 
          !/^#[A-Fa-f0-9]{8}$/.test(attributeValue)) {
        issues.push({
          file: filePath,
          type: 'WARNING',
          severity: 'medium',
          message: `发现包含 # 符号但未被引号包裹的表达式: ${fullMatch}`,
          suggestion: `检查 "${attributeValue}" 是否需要用引号包裹为字符串。
    例如: :${attributeName}="'${attributeValue}'"`,
          context: fullMatch
        })
      }
    }
    
    if (attributeValue.match(/^\d+[a-zA-Z]+$/)) {
      issues.push({
        file: filePath,
        type: 'WARNING',
        severity: 'medium',
        message: `发现可能的 CSS 值被错误绑定: ${fullMatch}`,
        suggestion: `值 "${attributeValue}" 看起来像是 CSS 值，如果是静态值请去掉冒号。
    错误写法: :${attributeName}="${attributeValue}"
    正确写法: ${attributeName}="${attributeValue}"`,
          context: fullMatch
      })
    }
  }
  
  return issues
}

function analyzeVueFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    const issues = []
    
    let templateMatch
    TEMPLATE_PATTERN.lastIndex = 0
    while ((templateMatch = TEMPLATE_PATTERN.exec(content)) !== null) {
      const templateContent = templateMatch[1]
      const templateIssues = analyzeTemplate(templateContent, filePath)
      issues.push(...templateIssues)
    }
    
    return issues
  } catch (error) {
    return [{
      file: filePath,
      type: 'ERROR',
      severity: 'critical',
      message: `无法读取文件: ${error.message}`,
      context: ''
    }]
  }
}

function runTests() {
  console.log('='.repeat(70))
  console.log('  Vue 模板语法检测工具')
  console.log('='.repeat(70))
  console.log()
  
  const projectDir = path.join(__dirname, '..')
  const vueFiles = findVueFiles(projectDir)
  
  console.log(`找到 ${vueFiles.length} 个 Vue 文件`)
  console.log()
  
  const allIssues = []
  let filesWithIssues = 0
  
  for (const file of vueFiles) {
    const issues = analyzeVueFile(file)
    if (issues.length > 0) {
      filesWithIssues++
      allIssues.push(...issues)
      
      const relativePath = path.relative(projectDir, file)
      console.log(`📁 ${relativePath}`)
      
      for (const issue of issues) {
        const severityIcon = issue.severity === 'high' ? '🔴' : issue.severity === 'medium' ? '🟡' : '🟢'
        console.log(`   ${severityIcon} [${issue.type}] ${issue.message}`)
        console.log(`      上下文: ${issue.context}`)
        console.log(`      建议: ${issue.suggestion}`)
        console.log()
      }
    }
  }
  
  console.log('='.repeat(70))
  console.log('  检测结果汇总')
  console.log('='.repeat(70))
  
  if (allIssues.length === 0) {
    console.log()
    console.log('✅ 所有 Vue 文件检测通过，没有发现问题！')
    console.log()
    process.exit(0)
  } else {
    const highIssues = allIssues.filter(i => i.severity === 'high').length
    const mediumIssues = allIssues.filter(i => i.severity === 'medium').length
    const lowIssues = allIssues.filter(i => i.severity === 'low').length
    
    console.log()
    console.log(`📊 问题统计:`)
    console.log(`   - 有问题的文件: ${filesWithIssues} 个`)
    console.log(`   - 严重问题 (🔴): ${highIssues} 个`)
    console.log(`   - 中等问题 (🟡): ${mediumIssues} 个`)
    console.log(`   - 轻微问题 (🟢): ${lowIssues} 个`)
    console.log()
    console.log(`⚠️  请检查上述问题并修复后再继续。`)
    console.log()
    process.exit(highIssues > 0 ? 1 : 0)
  }
}

runTests()
