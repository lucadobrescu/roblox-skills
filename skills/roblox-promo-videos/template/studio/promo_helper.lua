-- Filming helper for Roblox promo videos. Run on the playtest CLIENT via execute_luau; sets _G.Promo.
-- Everything here is client-only: nothing replicates or saves.
-- Game-specific bits (straw builder, item list, pet builder) are Slurp the Sea's; swap them for another game.
local P = game.Players.LocalPlayer
while not (P.Character and P.Character:FindFirstChild("HumanoidRootPart")) do task.wait(0.2) end
task.wait(1)
local RunS = game:GetService("RunService")
local RS = game.ReplicatedStorage
local SD = require(RS.StrawDesign)
local BM = require(RS.BeachModels)
local C = require(RS.GameConfig)
pcall(function() settings().Rendering.QualityLevel = Enum.QualityLevel.Level21 end)

-- slow: record camera moves at 1/slow speed (use 3 when Studio renders ~15 fps, 1 at 60 fps)
-- roll: 90 degree camera roll so the landscape viewport records a sharp portrait frame (rotate back with grabp.sh)
local Promo = { slow = 1, roll = math.rad(90), pets = {} }

function Promo.hideUI()
	for _, g in ipairs(P.PlayerGui:GetChildren()) do if g:IsA("LayerCollector") then g.Enabled = false end end
	pcall(function() game.StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false) end)
end

function Promo.fps()
	local n = 0
	local c = RunS.RenderStepped:Connect(function() n += 1 end)
	task.wait(1); c:Disconnect()
	Promo.slow = n > 40 and 1 or 3
	return n
end

-- straw by tier number or StrawSkins key; the real straw is hidden
function Promo.straw(which)
	local def = type(which) == "number" and C.Straws[which] or C.StrawSkins[which]
	local ch = P.Character
	local orig = ch:FindFirstChild("Straw")
	if orig then for _, p in ipairs(orig:GetDescendants()) do if p:IsA("BasePart") then p.Transparency = 1 end end end
	local old = ch:FindFirstChild("PromoStraw"); if old then old:Destroy() end
	local m = Instance.new("Model"); m.Name = "PromoStraw"; m.Parent = ch
	SD.build(def, ch.Head, m)
	return def.name
end

function Promo.place(pos, look)
	local hrp = P.Character.HumanoidRootPart
	hrp.Anchored = false
	P.Character:PivotTo(CFrame.lookAt(pos, Vector3.new(look.X, pos.Y, look.Z)))
	task.wait(0.2)
	hrp.Anchored = true
end

local function ease(t) return t < 0.5 and 4 * t * t * t or 1 - (-2 * t + 2) ^ 3 / 2 end
function Promo.set(p, a)
	workspace.CurrentCamera.CameraType = Enum.CameraType.Scriptable
	workspace.CurrentCamera.CFrame = CFrame.lookAt(p, a) * CFrame.Angles(0, 0, Promo.roll)
end
-- eased move from (p0 looking at a0) to (p1 looking at a1); dur is the final on-screen seconds
function Promo.cam(p0, a0, p1, a1, dur, fov0, fov1)
	local cam = workspace.CurrentCamera
	cam.CameraType = Enum.CameraType.Scriptable
	dur = dur * Promo.slow
	local s = os.clock(); local done = false; local conn
	conn = RunS.RenderStepped:Connect(function()
		local t = math.clamp((os.clock() - s) / dur, 0, 1)
		local e = ease(t)
		cam.FieldOfView = (fov0 or 50) + ((fov1 or fov0 or 50) - (fov0 or 50)) * e
		cam.CFrame = CFrame.lookAt(p0:Lerp(p1, e), a0:Lerp(a1, e)) * CFrame.Angles(0, 0, Promo.roll)
		if t >= 1 then done = true; conn:Disconnect() end
	end)
	while not done do task.wait() end
end

-- real drinking; the server also needs the player's InMatch attribute set to true
function Promo.drink(on) RS.Drink:FireServer(on) end

-- client-only lagoon drain / refill in 4-stud slabs
function Promo.drain(top, bottom, step)
	for y = top, bottom + 4, -4 do
		workspace.Terrain:ReplaceMaterial(Region3.new(Vector3.new(-324, y - 4, -324), Vector3.new(324, y, 324)):ExpandToGrid(4), 4, Enum.Material.Water, Enum.Material.Air)
		task.wait(step)
	end
end
function Promo.refill(bottom, top, step)
	for y = bottom, top - 4, 4 do
		workspace.Terrain:ReplaceMaterial(Region3.new(Vector3.new(-324, y, -324), Vector3.new(324, y + 4, 324)):ExpandToGrid(4), 4, Enum.Material.Air, Enum.Material.Water)
		task.wait(step)
	end
end

-- display copy of a loot item (shape, colour, $ tag) for close-ups
local lootF = workspace:FindFirstChild("PromoLoot") or Instance.new("Folder"); lootF.Name = "PromoLoot"; lootF.Parent = workspace
function Promo.clearLoot() lootF:ClearAllChildren() end
function Promo.item(name, pos, scale)
	local it; for _, x in ipairs(C.Items) do if x.name == name then it = x end end
	local p = Instance.new("Part"); p.Name = it.name; p.Shape = Enum.PartType[it.shape]
	p.Size = Vector3.one * it.size * (scale or 1); p.Color = it.color
	p.Material = it.value >= 100 and Enum.Material.Neon or Enum.Material.SmoothPlastic
	p.Anchored = true; p.CanCollide = false; p.Position = pos
	local tag = Instance.new("BillboardGui"); tag.Size = UDim2.fromOffset(110, 34); tag.StudsOffset = Vector3.new(0, 1.8, 0)
	local label = Instance.new("TextLabel"); label.BackgroundTransparency = 1; label.Size = UDim2.fromScale(1, 1); label.TextScaled = true
	label.Font = Enum.Font.GothamBold; label.Text = it.icon .. " $" .. it.value; label.TextColor3 = Color3.fromRGB(130, 255, 130); label.TextStrokeTransparency = 0
	label.Parent = tag; tag.Parent = p; p.Parent = lootF
	return p
end

-- white burst for reveals and swaps
function Promo.flash(cf, size, dur)
	local f = Instance.new("Part"); f.Shape = Enum.PartType.Ball; f.Material = Enum.Material.Neon; f.Color = Color3.fromRGB(255, 250, 230)
	f.Anchored = true; f.CanCollide = false; f.Size = Vector3.one; f.CFrame = cf; f.Parent = workspace
	local s = os.clock()
	local c; c = RunS.RenderStepped:Connect(function()
		local k = math.clamp((os.clock() - s) / (dur * Promo.slow), 0, 1)
		f.Size = Vector3.one * (1 + k * size); f.Transparency = k
		if k >= 1 then c:Disconnect(); f:Destroy() end
	end)
end

-- client-only pets that bob next to the player (or an anchor model such as an NPC)
local petF = workspace:FindFirstChild("PromoPets") or Instance.new("Folder"); petF.Name = "PromoPets"; petF.Parent = workspace
function Promo.clearPets() petF:ClearAllChildren(); Promo.pets = {} end
function Promo.pet(id, offset, anchor)
	local body = BM.pet(id, C.Pets[id], nil)
	for _, d in ipairs(body:GetDescendants()) do if d:IsA("BillboardGui") then d:Destroy() end end
	body.Anchored = true; body.Parent = petF
	table.insert(Promo.pets, { body = body, offset = offset, anchor = anchor })
end
local t0 = os.clock()
if _G.PromoPetConn then _G.PromoPetConn:Disconnect() end
_G.PromoPetConn = RunS.RenderStepped:Connect(function()
	local t = (os.clock() - t0) / Promo.slow
	for i, p in ipairs(Promo.pets) do
		local base = p.anchor and p.anchor:GetPivot() or (P.Character and P.Character:FindFirstChild("HumanoidRootPart") and P.Character.HumanoidRootPart.CFrame)
		if base and p.body.Parent then
			local o = p.offset
			p.body.CFrame = base * CFrame.new(o.X, o.Y + math.sin(t * 3 + i) * 0.25, o.Z) * CFrame.Angles(0, math.sin(t * 1.5 + i) * 0.3, 0)
		end
	end
end)

_G.Promo = Promo
Promo.hideUI()
return "Promo helper ready, fps " .. Promo.fps() .. ", slow " .. Promo.slow
