# 千里江山 · 舟行

运行预览：http://127.0.0.1:8221/ 。当前画段为6400×2000，不是整幅长卷。此目录是可直接部署的静态网页，无推理后端、外部CDN、npm构建或SharedArrayBuffer要求。

## 操作

点击画面锁定鼠标；WASD控制小舟沿狭长河域移动，鼠标或方向键转头，Esc释放鼠标。船随航行平移，朝向固定在世界中，转头不会改变船的朝向。向下看可见船身。

设置支持透视相机与匹配混合相机、视野、景物距离、纵深比例、清晰度、小舟与遮挡补全开关。原画按钮打开颜色来源对照。小舟移动和转头均有限制，未重建背面和画外景物。

## 本地运行与GitHub Pages

在项目根目录运行：

```powershell
.\.venv\Scripts\python.exe -m http.server 8221 --bind 127.0.0.1 --directory web_demo
```

若8221已经由本预览使用，无需再启动。发布时把本目录内容放在GitHub Pages的发布根目录即可。保持lib和splat文件的相对路径及大小写；直接file://打开会受浏览器ES模块限制。打包文件位于outputs/final_web_demo.zip。未自动发布到远程网站。

## 恢复的流程

1. 采用此前通过检查的温和Qwen写实参考，实际生成1536×480，用作估深和滤波引导；最终颜色来自原画及已补全河面。没有采用B全图强摄影化、轮廓变形或原画latent实验的结果。
2. 2560×800工作图分成三个1280×800窗口，50%重叠；局部相似变换配准参考图，再以官方DA3Mono-Large、process_res756在GPU推理。
3. 用配准后的写实RGB做joint bilateral，sigma_rgb=0.04、radius10、sigma_space5。重叠深度先对齐近中远尺度，再余弦加权融合；深度为相对相机Z，不是米。
4. 近山、中景、远山、河面与天空分离；采用现有OneFormer/RepViT-SAM蒙版，关键主峰有正负点提示。近山和中景后方用本地Qwen生成隐藏背景，mask外硬合成保持原画；天空为完整生成纹理并锚定原画色调。生成工作流和采用资产保留在outputs/baseline_assets。
5. 使用纯混合反投影：X=(u-cx)/f，Y=(v-cy)*Z/f，Z为深度。横向位置不乘深度，没有额外深度相关X补偿。纵深使用0.70+0.45*log(d/0.70)展示标定，不截断；范围约0.250～1.734，不是物理尺度。
6. 1920×600网格初始化法线与切平面；足迹由投影雅可比计算，掠射尺度限制到约2.22倍正面等效。对同物体、同层且连续的陡坡单元，用四个子像素surfel替换原单元，净增加225,810个点，避免跨遮挡边界插值。隐藏背景覆盖整个遮挡mask，而非仅窄边带。
7. CUDA gsplat 2DGS做100步参考视图优化，只更新尺度与透明度，固定位置、法线、颜色。最终1,452,153个景物surfel，另有小舟。WebGL用薄3D Gaussian近似渲染这些surfel，并非原生2DGS光栅器。

已采用的Qwen提示词和原始工作流见outputs/final_pipeline/pipeline.json、baseline_qwen_workflow.json。另保存了轻微坡面光照增强的可选追加句，但当前未重新生成，避免把未经验证的新几何混入恢复基线。

## 复现和验证

```powershell
.\.venv\Scripts\python.exe scripts/final_prepare.py
.\.venv-surfel\Scripts\python.exe scripts/final_surfels.py
.\.venv\Scripts\python.exe scripts/check_final_web.py
```

上述重用已验证的图像、深度和分层资产。需要重新跑深度时，先运行scripts/segment_depth_prepare.py、scripts/segment_depth_sky.py（.venv-wonder环境）与scripts/segment_depth_run.py。图像配准失败时会停止，不会使用未经校验的全局回退变换。

环境：Python3.10.18；.venv与.venv-surfel均为PyTorch2.7.1+cu128，CUDA运行时12.8；gsplat1.5.3，RTX4070 Laptop 8GB。当前100步优化与导出约21.7秒，PyTorch峰值分配610MiB，不含其他应用、浏览器及驱动占用。自动检查记录和截图位于outputs/final_pipeline；帧率会受设备、窗口大小和清晰度影响。

## 限制与来源

这是单视图2.5D原型。隐藏几何深度为可见后层深度延拓并约束在遮挡物之后，未验证为真实背面；分割存在误差。移动或转头仍可能出现拉丝、遮挡错位、边界缺口；小舟近距离纹理也有旧资产的模糊。这些问题不能仅靠joint bilateral解决。颜色虽然取自原画，重采样和Gaussian渲染不会逐像素复刻原图。

原画数字图为Wikimedia Commons转载版本，原卷39974×1600，原画段裁取(12500,0,18900,1600)后向下补400像素。不能称作故宫直接扫描。来源：
[完整数字图](<https://commons.wikimedia.org/wiki/File:Wang_Ximeng._A_Thousand_Li_of_Rivers_and_Mountains._(Complete,_51,3x1191,5_cm)._1113._Palace_museum,_Beijing.jpg>)。
Three.js和GaussianSplats3D的MIT许可证保留在lib目录。
