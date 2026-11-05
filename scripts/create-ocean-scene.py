import bpy, math, random, json, os
from mathutils import Vector

random.seed(42)
ROOT = r"C:\Users\91906\Desktop\3DPortfolio"
OUT = os.path.join(ROOT, "public", "ocean")
os.makedirs(OUT, exist_ok=True)

# This scene is deliberately independent of the existing alpine scene and assets.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name != "Collection": bpy.data.collections.remove(c)
root = bpy.context.scene.collection
for name in ["Ocean_Surface", "Underwater_Terrain", "Coral_Reef", "Coral_Details", "Rock_Formations", "Underwater_Canyon", "Marine_Life", "Jellyfish", "Deep_Sea_Environment", "Bioluminescent_Elements", "Lighting_Reference"]:
    col = bpy.data.collections.new(name); root.children.link(col)
COL = {c.name:c for c in bpy.data.collections}

def move_to(obj, collection):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    COL[collection].objects.link(obj)
    return obj

def mat(name, color, rough=.42, metallic=0, emission=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metallic
    if emission:
        p.inputs['Emission Color'].default_value=(*color,1); p.inputs['Emission Strength'].default_value=emission
    return m

ocean=mat("Lagoon | translucent teal",(.025,.43,.48),.19,.25)
rockM=[mat("Basalt | blue shale",(.028,.09,.12),.8),mat("Basalt | teal sediment",(.055,.15,.16),.82),mat("Basalt | abyss",(.009,.027,.05),.9)]
coralM=[mat("Coral | rose fan",(.77,.20,.16),.6),mat("Coral | pale ochre",(.91,.55,.24),.6),mat("Coral | soft lavender",(.45,.30,.46),.62),mat("Coral | sea glass",(.09,.48,.40),.62),mat("Coral | ivory",(.78,.74,.58),.65)]
plantM=mat("Kelp | deep emerald",(.028,.26,.16),.7)
fishM=[mat("Reef fish | silver blue",(.24,.72,.78),.28,.28),mat("Reef fish | amber",(.95,.49,.12),.32,.2)]
glowM=mat("Bioluminescence | cyan",(.025,.72,.9),.22,.05,2.4)
purpleM=mat("Bioluminescence | violet",(.3,.17,.75),.25,.0,1.0)
whaleM=mat("Whale | midnight silhouette",(.018,.055,.085),.34)

def rock(name, loc, scale, material, detail=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1, location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale
    for v in o.data.vertices:
        co=v.co; n=1+.10*math.sin(co.x*8+co.z*6)+.07*math.sin(co.y*11+co.x*4)+random.uniform(-.045,.045)
        v.co*=n
    o.data.materials.append(material); o.modifiers.new("Weathered silhouette",'SMOOTH').factor=.32
    for p in o.data.polygons:p.use_smooth=True
    return move_to(o,"Rock_Formations")

def curve(name, pts, bevel, material, collection):
    c=bpy.data.curves.new(name,"CURVE"); c.dimensions='3D'; c.resolution_u=2; c.bevel_depth=bevel; c.bevel_resolution=2
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for b,pt in zip(s.bezier_points,pts): b.co=pt; b.handle_left_type='AUTO'; b.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c); COL[collection].objects.link(o); o.data.materials.append(material); return o

# Large, independently controllable surface. The site adds its real-time wave shader.
bpy.ops.mesh.primitive_grid_add(x_subdivisions=80,y_subdivisions=80,size=1,location=(0,0,0))
surface=bpy.context.object; surface.name="Ocean | sunrise water sheet"; surface.scale=(150,150,1); surface.data.materials.append(ocean); move_to(surface,"Ocean_Surface")
surface.rotation_euler[0]=math.pi/2  # the journey uses Blender Y as its vertical depth axis
for v in surface.data.vertices:
    x,y=v.co.x*150,v.co.y*150
    v.co.z=.07*math.sin(x*.16+y*.08)+.04*math.cos(y*.22-x*.11)

# Broad geological walls frame a clear, navigable camera corridor.
for side in [-1,1]:
    for i in range(18):
        y=-12-i*10+random.uniform(-3,3); z=-14-i*8+random.uniform(-12,12)
        x=side*(25+random.uniform(0,24)); s=random.uniform(7,19)
        rock(f"Canyon wall | {side:+d} | {i:02d}",(x,y,z),(s*1.15,s*1.55,s*1.0),rockM[min(2,i//8)],2)
    for j in range(7):
        rock(f"Ledge | {side:+d} | {j:02d}",(side*random.uniform(14,29),-56-j*14,random.uniform(-72,16)),(random.uniform(5,11),random.uniform(4,9),random.uniform(7,15)),rockM[1],2)

# Living reef beds, spaciously arranged with irregular coral clusters.
for i in range(44):
    x=random.uniform(-26,26); z=random.uniform(-37,18); y=-17-random.uniform(0,4)
    if abs(x)<5 and z<4: continue
    base=Vector((x,y,z)); scale=random.uniform(1.0,3.1)
    # Organic branching coral fans, with a few naturally knuckled stems.
    for b in range(random.randint(3,6)):
        angle=random.random()*math.tau; length=scale*random.uniform(.7,1.65)
        pts=[base+Vector((math.cos(angle)*length*t, -length*.18*t, math.sin(angle)*length*t))+Vector((0,-b*.08,0)) for t in (0,.45,1)]
        curve(f"Branch coral | {i:02d}.{b:02d}",pts,random.uniform(.09,.2)*scale*.35,random.choice(coralM),"Coral_Reef")
    # Plump coral heads create diverse masses between branching forms.
    if i%2==0:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=base)
        o=bpy.context.object;o.name=f"Coral head | {i:02d}";o.scale=(scale*.75,scale*.42,scale*.65);o.data.materials.append(random.choice(coralM));move_to(o,"Coral_Details")

# Sparse kelp gardens with tapered, wind-shaped fronds.
for i in range(30):
    x=random.uniform(-32,32); z=random.uniform(-42,8); y=-17
    if abs(x)<8 and z<0: continue
    h=random.uniform(2.5,8)
    for f in range(random.randint(2,4)):
        dx=random.uniform(-1.5,1.5)
        curve(f"Kelp frond | {i:02d}.{f:02d}",[(x+dx,y,z),(x+dx*1.5,y-h*.5,z+random.uniform(-.8,.8)),(x+dx*2.2,y-h,z+random.uniform(-1.5,1.5))],random.uniform(.07,.16),plantM,"Coral_Details")

# Fish silhouettes are small, custom, non-cartoon meshes and sit as loose schools.
def fish(name, pos, size, material, heading=0):
    verts=[(-1,0,0),(-.28,.28,0),(.45,.16,0),(.78,0,0),(.45,-.16,0),(-.28,-.28,0),(1.42,0,0)]
    faces=[(0,1,2,3,4,5),(3,2,6),(4,3,6)]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.materials.append(material)
    o=bpy.data.objects.new(name,me);COL["Marine_Life"].objects.link(o);o.location=pos;o.scale=(size,size*.6,size*.6);o.rotation_euler[1]=heading
    return o
for school in range(9):
    cx=random.uniform(-30,30); cy=-random.uniform(12,74); cz=random.uniform(-43,15)
    for j in range(random.randint(9,16)):
        fish(f"Reef fish | school {school+1:02d} | {j+1:02d}",(cx+random.gauss(0,2.6),cy+random.gauss(0,1.2),cz+random.gauss(0,3.2)),random.uniform(.42,.95),fishM[j%2],random.uniform(-.35,.35))

# Jellyfish bells, trailing tendrils and restrained glowing cues.
for i in range(11):
    x=random.uniform(-23,23); y=-82-i*8+random.uniform(-2,2); z=random.uniform(-45,15); r=random.uniform(1.5,3.8)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=1,location=(x,y,z))
    bell=bpy.context.object;bell.name=f"Jellyfish bell | {i+1:02d}";bell.scale=(r*.78,r*.52,r*.7);bell.data.materials.append(glowM if i%3 else purpleM);move_to(bell,"Jellyfish")
    for t in range(6):
        off=(t-2.5)*r*.20
        curve(f"Jellyfish tentacle | {i+1:02d}.{t+1:02d}",[(x+off,y-r*.25,z),(x+off*1.2,y-r*1.5,z+math.sin(t*3+i)*.45),(x+off*.7,y-r*2.9,z+math.cos(t+i)*.75)],.035,glowM,"Jellyfish")

# A few large, quiet abyssal bio lights and a distant whale silhouette.
for i in range(25):
    x=random.uniform(-42,42); y=-130-random.uniform(0,52); z=random.uniform(-105,20)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.12,.38),location=(x,y,z))
    o=bpy.context.object;o.name=f"Plankton glow | {i+1:02d}";o.data.materials.append(glowM if i%5 else purpleM);move_to(o,"Bioluminescent_Elements")
rock("Abyssal massif | west",(-46,-166,-42),(32,27,39),rockM[2],2)
rock("Abyssal massif | east",(51,-176,-63),(39,32,51),rockM[2],2)
rock("Abyssal spire | distant",(-4,-189,-119),(23,40,25),rockM[2],2)
# Whale: a smooth elongated distant form, kept intentionally silhouetted.
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=1,location=(5,-160,-111))
whale=bpy.context.object;whale.name="Distant whale | abyss silhouette";whale.scale=(10,3.1,2.8);whale.data.materials.append(whaleM);move_to(whale,"Marine_Life")

# Sea floor gradient landforms at chapter landmarks.
for i in range(12):
    rock(f"Deep sea terrain | {i+1:02d}",(random.uniform(-38,38),-118-random.uniform(0,42),random.uniform(-104,28)),(random.uniform(5,14),random.uniform(3,10),random.uniform(7,19)),rockM[2],2)

# Viewport/render reference lighting and camera in a separate collection.
world=bpy.context.scene.world or bpy.data.worlds.new("Abyss | world")
bpy.context.scene.world=world;world.color=(.015,.07,.12)
def area(name,loc,color,power,size,target):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.color=color;data.shape='DISK';data.size=size
    o=bpy.data.objects.new(name,data);COL['Lighting_Reference'].objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area("Sunshaft | surface",(0,24,0),(0.54,.84,1),14000,32,(0,-24,0))
area("Reef fill | cyan",(0,-15,3),(.09,.55,.72),2200,18,(0,-25,-20))
area("Abyss glimmer",(0,-118,-40),(.05,.48,.8),850,12,(0,-158,-82))
bpy.ops.object.camera_add(location=(0,8,32));cam=bpy.context.object;cam.name="Camera | scroll route reference";cam.data.lens=34;cam.rotation_euler=(Vector((0,0,-10))-cam.location).to_track_quat('-Z','Y').to_euler();move_to(cam,"Lighting_Reference")
scene=bpy.context.scene;scene.camera=cam;scene.render.engine='BLENDER_EEVEE_NEXT';scene.render.resolution_x=1600;scene.render.resolution_y=900;scene.render.resolution_percentage=70
scene.view_settings.view_transform='AgX'

route={"title":"Into the Blue","units":"Blender metres; Y is depth (negative is down)","chapters":[
 {"id":"surface","name":"The Surface","at":0.0,"position":[0,9,31],"lookAt":[0,0,-8]},
 {"id":"descent","name":"The Descent","at":0.16,"position":[0,-8,22],"lookAt":[0,-13,-12]},
 {"id":"reef","name":"The Living Reef","at":0.35,"position":[-3,-24,13],"lookAt":[0,-24,-18]},
 {"id":"canyon","name":"The Unknown Depths","at":0.56,"position":[-1,-56,3],"lookAt":[0,-61,-35]},
 {"id":"bioluminescent","name":"The Bioluminescent World","at":0.78,"position":[1,-103,0],"lookAt":[0,-109,-39]},
 {"id":"abyss","name":"The Abyss","at":1.0,"position":[0,-174,19],"lookAt":[0,-173,-62]}]}
with open(os.path.join(OUT,"camera_route.json"),"w") as f:json.dump(route,f,indent=2)

# Save an editable scene and export the environment as a web asset.
blend=os.path.join(OUT,"scene.blend");bpy.ops.wm.save_as_mainfile(filepath=blend)
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
    if o.type in {'MESH','CURVE'}:o.select_set(True)
bpy.context.view_layer.objects.active=surface
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,"into-the-blue.glb"),export_format='GLB',use_selection=True,export_apply=True,export_yup=False,export_materials='EXPORT',export_cameras=False,export_lights=False)
with open(os.path.join(OUT,"optimization_report.txt"),"w") as f:
    f.write("INTO THE BLUE — procedural web environment\n")
    f.write(f"Blender {bpy.app.version_string}; GLB, mesh + PBR material export\nObjects: {len(bpy.context.scene.objects)}\n")
    f.write("Scene organized into independent surface, terrain, reef, canyon, marine life, jellyfish and abyss collections.\n")
    f.write("Runtime animation (water, camera, particles and marine motion) is driven by scroll and shaders in the website.\n")
print("Saved",blend,"with",len(bpy.context.scene.objects),"objects")
