<template>
  <el-table
    :data="data"
    border
    stripe
    style="width: 100%"
    :header-cell-style="headerCellStyle"
    :cell-style="cellStyle"
  >
    <el-table-column
      v-for="col in columns"
      :key="col.prop"
      :prop="col.prop"
      :label="!col.headerSlot ? col.label : undefined"
      :align="col.align || 'center'"
      :show-overflow-tooltip="col.showOverflowTooltip !== false"
      :fixed="col.prop === 'action' ? 'right' : false"
      :width="col.width"
    >
      <template  #header="scope">
        <slot :name="col.headerSlot" v-bind="scope" />
        {{ col.label  }}
      </template>
      <template #default="scope">
        <slot v-if="col.slot" :name="col.slot" v-bind="scope" />
        <span v-else>{{ scope.row[col.prop]}}</span>
      </template>
    </el-table-column>
  </el-table>
</template>

<script>
export default {
  name: 'BaseTable',
  props: {
    columns: {
      type: Array,
      required: true
    },
    data: {
      type: Array,
      required: true
    },
    currentPage: {
      type: Number,
      default: 1
    },
    pageSize: {
      type: Number,
      default: 10
    }
  },
  methods: {
    headerCellStyle() {
      return {
        background: '#eaf4fb',
        color: '#000',
        fontWeight: 'bold',
        fontSize: '15px',
        borderRight: '1px solid #fff',
        padding: '8px 0',
        textAlign: 'center'
      }
    },
    cellStyle({column, row}) {
      // 检查列配置中是否设置了换行
      const columnConfig = this.columns.find(col => col.prop === column.property);
      
      // 如果明确设置了wrap为true，则启用换行
      if (columnConfig && columnConfig.wrap === true) {
        return {
          textAlign: 'center',
          whiteSpace: 'normal',
          wordBreak: 'break-word',
          lineHeight: '1.4',
          padding: '8px 12px'
        }
      }
      // 如果明确设置了wrap为false，则强制不换行（用于操作列等）
      if (columnConfig && columnConfig.wrap) {
        // console.log('111');
        
        return {
          textAlign: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }
      }
      
      // 只对字符串字段省略，数字等不处理
      const stringFields = ['name','college','title','industry1','industry2','industry3','researchDirection','achievement','transformStatus','transformPotential'];
      if (stringFields.includes(column.property)) {
        return {
          textAlign: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          wordBreak: "break-word"
        }
      }
      
      // 默认样式
      return {
        textAlign: 'center'
      }
    }
  }
}
</script>

<style>
.el-tooltip__popper {
  max-width: 500px !important;
}
 .el-tooltip {
  width: auto !important;
}
td {
  border: none !important;
}
</style> 