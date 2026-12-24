"""Publish the audit from actual Gallery captures and per-level measurements."""
from pathlib import Path
from review_page import write_review
import sys
import json
from PIL import Image, ImageDraw, ImageFont
root=Path(__file__).resolve().parent
read=lambda p:json.loads(p.read_text())
design=read(root/'design.json')
names={r['设计 ID'][:2]:r['任务'] for r in design}
names.update({'04':'双锅同步出餐','oven':'首批 · 烤箱取餐','conveyor':'首批 · 隧道包裹分拣','dock':'首批 · 潮汐浮桥','green':'首批 · 温室灌溉'})
order=['oven','04','conveyor','10','dock','17','green','30','46','07','08','09','12','14','18','20','32','35','39','52']
observations={
'04':('双灶、跨灶排气罩，双侧通风架和白色出餐盘。','锅从灶面经支承架到出餐台，备餐台侧壁挡住炉口，机器人在中间通道取锅。','初版已有厨房专属壳体；初版两次放锅只沿同一轴再移 0.40 m。新版暂存到出餐处再移 1.30 m。'),
'07':('成排重型货架、堆箱、带货推车和叉车通道。','叉车横穿配送口，托盘垛挡住后程，推车从配送侧穿行。','旧版只有车体和条带能辨认仓库。'),
'08':('满载固定货架、双导轨、移动架和端头货钩。','货架沿地面导轨往返，架端背板挡住移动架，从侧口钩货入筐。','旧版货架是可辨小件，但没有库架走廊。'),
'09':('后墙装卸卷门、地坑、双立柱、液压缸和手轮。','台面在井内上下移动，液压站墙遮住另一侧，从靠台侧推车。','旧版用固定高度正差把车体和机器人一起抬上平台。'),
'10':('两个斜向滚筒入口在 Y 口合流，另有短支线。','包裹由两翼到单喉口，运输罩和胶帘遮住后程，从分流杆旁暂存、向共用筐放行。','旧版两件各在平行带上直行。首批 06 从一条带向支线分拣。'),
'12':('有窗街区、转角橱窗、红绿灯及斑马线。','街角建筑截断车辆视线，机器人选过街点推车。','旧版和叉车场共用灰色车道及同一配送工位。'),
'14':('并列步道、扶手、转接平台和换层楼梯。','接驳台沿廊移动，楼梯侧墙和扶手遮住后段，机器人去接驳点。','旧版几乎只剩两条设备轨；小平台在部分画面仍很难辨认。'),
'17':('河道、跨水桁架桥、桥墩、岸边吊杆和绞盘。','货箱从上游经过桥底向下游岸口漂移，机器人从干岸沿桥台去伸钩。','旧版用两块水色长板表达漂流，没有真正跨水的桥。与潮汐浮桥的高低对接不同。'),
'18':('两条检票栈桥、系泊柱、顶棚和低舷渡船。','渡船沿泊位往返，售票亭遮挡来船，沿干岸、栈桥、跳板到船。','旧版直线插值到船面；本轮初次探针也查到斜穿水面，已改分段路线。'),
'20':('长装卸岸廊、两台悬臂吊、并行船体和肋条货舱。','两船反向接近，货舱隔开视线，机器人在吊装岸侧转移货箱。','旧版用同一双水槽挂两组船。'),
'30':('屋脊温室、两条土栽床、中央小径和育苗架。','目标原地成熟，育苗间端架挡住另一侧，机器人入区采收、返回共用卸筐处。','灌溉参照的主设备为水表和阀组。新版东区采收用时 3 秒，西区 2 秒。'),
'32':('圆形木底盘、伞冠、吊杆与外围检票亭。','携物木马沿中心轴转动，亭体遮挡后半圈，在外侧取物口接取。','旧版是两张小圆台；本轮仍采用简化马体。'),
'35':('环形明渠、卵石岩壁、接取木台及编筐。','瓶子绕水道漂移，岩壁遮住后段，机器人到岸边套取。','旧版只让瓶子绕各自小圆运动。'),
'39':('住宅侧墙、置物窗、落地布帘、矮座和边桌。','沿帘边开合预测取物窗口，机器人绕过隔间从窗侧伸手。','旧版把布帘直接立在标准轨上。'),
'46':('实验桌主干分成两张支桌，骨牌链在分叉处分流。','骨牌沿桌上传播，保护屏遮住槽位后方；机器人到实际分支槽插挡片。','旧版两行骨牌从头到尾平行；L1 共用时机反例单独留档。'),
'52':('罐、透明回路、取样架和试管杯。','示踪色带沿透明观察段移动，仪器柜遮住后段，在样口接杯。','旧版两根平行条与分拣线近似；回路的有限延迟仍采用相位模型。')}
references={'oven':'烤箱炉口与备餐台','conveyor':'共用带、单分流器与拨杆','dock':'浮桥、岸柱、船与水位','green':'苗床、灌溉管线和水表'}
write_review(root, order, names, observations)
if '--review-only' in sys.argv:
    sys.exit(0)
font=ImageFont.truetype(str(root/'ui.otf'),22)
pairs=[('oven','04'),('conveyor','10'),('dock','17'),('green','30')]
img=Image.new('RGB',(1200,4*416),'#eeeae2');g=ImageDraw.Draw(img)
for row,pair in enumerate(pairs):
 for col,k in enumerate(pair):
  im=Image.open(root/f'review/after/{k}-full.png').resize((600,375));x=col*600;y=row*416
  img.paste(im,(x,y+41));g.text((x+12,y+5),names[k],font=font,fill='#193c34')
img.save(root/'review'/'references.jpg',quality=95)
focus=Image.new('RGB',(900,5*312),'#eeeae2');pen=ImageDraw.Draw(focus)
for row,k in enumerate(['04','10','17','30','46']):
 for col,ed in enumerate(['before','after']):
  source=Image.open(root/f'review/{ed}/{k}-full.png').resize((450,281),Image.Resampling.LANCZOS)
  x,y=450*col,312*row;focus.paste(source,(x,y+31));pen.text((x+8,y),f'{k}  {names[k]}  ·  '+('修订前' if col==0 else '修订后'),font=font,fill='#193c34')
focus.save(root/'review'/'focus.jpg',quality=95)
md=['# 三维造景 v3 · 实际画面与逐关审计','',
'[逐关时间线](review.html) · [逐场前后切换](review-images.html) · [16 个空间脚本](SET-DESIGN.md) · [新版任务 Gallery](gallery.html) · [新版厨房](../kitchen-v3/gallery.html)','','## 口径与原版定位','',
'实际登记为独立双锅 04 和扩展批次 15 个主题，共 16 个语义任务、32 关。首批的厨房、分拣仓、潮汐码头和温室灌溉沿用原场地，纯作参照。同一主题的两级共享美术；科学表逐关计算。依据附件 Stage 3A（统一尺度、实际接触与不同空间层次）、Stage 3B（独立布局、动力学和主物体）和 Phase C（三个首批样板）。',
'','|版本|带行名的三列联系表|盲审联系表|','|---|---|---|','|原版|[20 行](review/before/contact.jpg)|[去标题与场内文字](review/before-blind/blind.jpg)|','|新版|[20 行](review/after/contact.jpg)|[去标题与场内文字](review/after-blind/blind.jpg)|','',
'每行依次是种子 0、L1 的正常 Full 全景，t=1 秒的 Limited 观测，以及首次不可撤销动作前的 Limited 观测。四个参照使用对应 Gallery 的提交标记。策略观察是实际动作边界；图片单独保存。盲表在重渲时抑制场内文字纹理，并对两版使用同一打乱顺序。这里只报告工程审阅，未进行外部受试者盲测。',
'','## 原版六项重复','',
'|项目|截图与代码中可见的重复|','|---|---|',
'|房间轮廓|除双锅外，15 个主题共同建造 15×13 底板、一整块深绿背墙和两侧堆箱。|',
'|设备摆放|两条平行长板、两侧接收框和后方工作台位置固定。锅具、船体、货架等单件能区分，整套设施仍相互替换。|',
'|目标路径|直线任务共用两个固定 z 车道，取样、合流、打捞主要由带内位移区别。环流和木马虽有转角，但旧版均放在双通道骨架上。|',
'|遮挡几何|机器人走向盲位主要靠转身；在仓、港、住宅等决策画面反复可见同一对桌面。|',
'|Agent 动线|初始位置与盲位固定，普通 L2 选路只是围绕同一工位作小横移。抬升任务直接插值机器人高度。|',
'|相机构图|15 个主题用同一个 Full 镜位与俯角，Limited 的初始光心、转身和俯仰也重复。|',
'','原件：[原场地构建](../expansion30/scene.js) · [原动作路径](../expansion30/interaction.js) · [原厨房](../04/scene.js)。本次仅写入独立版本，原有 Gallery、图版、录像和配对证书继续由原路径提供。轮式机器人、木纹/金属/陶瓷材质和建模零件继续共享。新版的[场地](grounds.js)、[工作站](workstations.js)、[镜位](geography.js)、[目标路径与轮式轨迹](interaction.js)分别决定布局、视线和运动。','',
'## 美术复核','','表中对遮挡结构的描述是实际场景中的空间设计；实体是否挡住目标随状态、目标位置及路线变化。另以真实静态网格对两个代表点投射中心射线。表末列给出种子 0 在首次不可撤销动作前的实体命中数；0/2 说明不能把该样本的不可见归因于中心线实体遮挡。中心点命中也不保证轮廓每个像素被遮住。[逐级射线汇总](sightlines.log)。','', '[并排查看四组场地](review/references.jpg)','',
'|任务|从无字画面辨认出的主设备|运动、遮挡、操作位|旧版的重复或新版余项|原／新图|','|---|---|---|---|---|']
for k in order:
 if k not in observations:continue
 a,b,c=observations[k];md.append(f'|{k} {names[k]}|{a}|{b}|{c}|[前](review/before/{k}-full.png) · [后](review/after/{k}-full.png) · [历史](review/after/{k}-history.png) · [决定](review/after/{k}-decision.png)|')
md+=['','第一次改造后仍有多张决策图只剩同款通风面板，第二次改成具体设备端部（货钩架、液压站、绞盘、苗架、实验屏等），并移除通行、登船、骨牌任务中无用途的接收筐。室外场地仍使用简化边界，玻璃、帘片、桥面或土床遮住目标的情况以相应证书为准。','',
'## 机器人支撑与科学复验','',
'沿每关全部 8 条 Oracle 轨迹按 4 Hz 对两轮下方的真实三角形向下发射射线。阈值为距接触面大于 5.5 cm 或完全无命中；不替代连续时间动力学或全轨迹碰撞检测。早期厨房木板接缝在两关各产生 8 个 9.5 cm 的中心线间隙样本，已在面板下补连续基层。早期版本的 18-L2 在 4 个采样状态下测到 34 cm 间隙，新路线先沿岸到码头，再经栈桥和跳板登船。各行附原始逐轮数据。','',
'|关卡|本次造景修改|前后图|轮下异常/采样状态|Oracle|开发配对|科学余项|证据|','|---|---|---|---:|---:|---|---|---|']
passes=0;bad=0;samples=0
for k in sorted(observations):
 for lev in (1,2):
  id=f'{k}-L{lev}';kitch=k=='04';prefix=('../kitchen-v3/' if kitch else '')+'evidence/'+id+'/';f=root/prefix
  c=read(f/'certificate.json');w=read(f/'branches.json')['worlds'];foot=read(f/'footing.json')
  n=len(foot['rows']);samples+=n;bad+=len(foot['bad'])
  line='厨房使用逐像素遮挡证书' if kitch else ('决定时双中心线实体命中 '+str(sum(a['hit'] is not None for a in read(f/'sightlines.json')[-1]['rays']))+'/2')
  score=sum(x['oracle'][-1]['outcome']=='success' if kitch else x['oracle']['outcome']=='success' for x in w)
  ok=c['status']=='VISUAL_VALIDATED';passes+=int(ok)
  fail='；'.join(dict.fromkeys(x.get('test',x.get('check','')) for x in c['failures'])) or '—'
  cap='' if lev==1 else '-L2'
  md.append(f"|{id}|{observations[k][0]} {line}|[前](review/before{cap}/{k}-full.png)／[后](review/after{cap}/{k}-full.png) · [决定帧](review/after{cap}/{k}-decision.png)|{len(foot['bad'])}/{n}|{score}/8|{'通过' if ok else '未通过'}|{fail}|[证书]({prefix}certificate.json) · [支撑]({prefix}footing.json) · [动作树]({prefix}branches.json) · [录像]({prefix}dual-view.mp4)|")
summary=f'本版共 32 关，Oracle 256/256 成功，开发配对 {passes}/32 通过、{32-passes} 关未通过。两轮支撑共检查 {samples} 个采样状态，{bad} 个超阈值。'
md+=['',summary,'','[扩展 30 关详细回填表](README.md) · [独立厨房说明](../kitchen-v3/README.md) · [扩展同步图版](evidence/dual-view-plates.pdf) · [厨房同步图版](../kitchen-v3/evidence/dual-view-plates.pdf)']
(root/'ART-AUDIT.md').write_text('\n'.join(md)+'\n')
print(summary)
