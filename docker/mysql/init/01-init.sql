-- 创建数据库
CREATE DATABASE IF NOT EXISTS thermal_data_processor 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE thermal_data_processor;

-- 创建用户（如果不存在）
CREATE USER IF NOT EXISTS 'thermal'@'%' IDENTIFIED BY '123qwe!@#';
GRANT ALL PRIVILEGES ON thermal_data_processor.* TO 'thermal'@'%';
FLUSH PRIVILEGES;

-- 设置时区
SET time_zone = '+8:00';

-- 创建基础表结构
CREATE TABLE IF NOT EXISTS `thermal_satellite` (
  `satellite_id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT '卫星ID',
  `satellite_name` varchar(100) NOT NULL COMMENT '卫星名称',
  `satellite_model` varchar(100) DEFAULT NULL COMMENT '卫星型号',
  `responsible_person` varchar(100) DEFAULT NULL COMMENT '负责人',
  `satellite_location` varchar(200) DEFAULT NULL COMMENT '卫星位置',
  `status` int(11) DEFAULT NULL COMMENT '状态',
  `start_time` datetime DEFAULT NULL COMMENT '开始时间',
  `end_time` datetime DEFAULT NULL COMMENT '结束时间',
  `recording` tinyint(1) DEFAULT NULL COMMENT '是否记录',
  `record_start_time` datetime DEFAULT NULL COMMENT '记录开始时间',
  `record_start_state` int(11) DEFAULT NULL COMMENT '记录开始状态',
  `state` int(11) DEFAULT NULL COMMENT '状态',
  `cycle` int(11) DEFAULT NULL COMMENT '周期',
  `create_by` varchar(100) DEFAULT NULL COMMENT '创建人',
  `update_by` varchar(100) DEFAULT NULL COMMENT '更新人',
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `del_flag` char(1) DEFAULT '0' COMMENT '删除标志（0代表存在 1代表删除）',
  `onboard_interval` int(11) DEFAULT NULL COMMENT '机载间隔',
  `infrared_interval` int(11) DEFAULT NULL COMMENT '红外间隔',
  `thermocouple_interval` int(11) DEFAULT NULL COMMENT '热电偶间隔',
  PRIMARY KEY (`satellite_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='热控卫星表';

-- 创建机载数据配置表
CREATE TABLE IF NOT EXISTS `thermal_satellite_onboard_data_config` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT COMMENT 'ID',
  `satellite_id` bigint(20) NOT NULL COMMENT '卫星ID',
  `data_source_type` int(11) DEFAULT NULL COMMENT '数据源类型',
  `dll_file_ids` varchar(500) DEFAULT NULL COMMENT 'DLL文件ID',
  `dll_config_path` varchar(500) DEFAULT NULL COMMENT 'DLL配置路径',
  `udp_address` varchar(100) DEFAULT NULL COMMENT 'UDP地址',
  `udp_port` int(11) DEFAULT NULL COMMENT 'UDP端口',
  `massive_data_name` varchar(200) DEFAULT NULL COMMENT '海量数据名称',
  `high_limit` decimal(10,2) DEFAULT NULL COMMENT '上限',
  `low_limit` decimal(10,2) DEFAULT NULL COMMENT '下限',
  `previous_frame_deviation` decimal(10,2) DEFAULT NULL COMMENT '前帧偏差',
  `create_by` varchar(100) DEFAULT NULL COMMENT '创建人',
  `update_by` varchar(100) DEFAULT NULL COMMENT '更新人',
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `del_flag` char(1) DEFAULT '0' COMMENT '删除标志（0代表存在 1代表删除）',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='卫星机载数据配置表';

-- 插入一些示例数据
INSERT INTO `thermal_satellite` (`satellite_name`, `satellite_model`, `responsible_person`, `status`, `del_flag`) VALUES
('测试卫星1', 'TS-1', '张三', 6, '0'),
('测试卫星2', 'TS-2', '李四', 6, '0'); 