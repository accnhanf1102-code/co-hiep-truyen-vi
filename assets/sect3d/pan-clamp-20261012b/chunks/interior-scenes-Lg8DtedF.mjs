//#region scene3d/src/interior-scenes.js
var scenes = {
	library: {
		label: "Tàng Kinh Các",
		file: "sub_scene/library_interior.glb",
		azimuth: 38
	},
	council: {
		label: "Nghị Sự Sảnh",
		file: "sub_scene/council_hall.glb",
		azimuth: 38
	},
	alchemy: {
		label: "Đan Phòng",
		file: "sub_scene/alchemy_room.glb",
		azimuth: 38
	},
	kitchen: {
		label: "Hỏa Phòng",
		file: "sub_scene/kitchen_room.glb",
		azimuth: -34
	},
	male_quarters: {
		label: "Nam Xá",
		file: "sub_scene/male_quarters.glb",
		azimuth: -38
	},
	female_quarters: {
		label: "Nữ Xá",
		file: "sub_scene/female_quarters.glb",
		azimuth: Math.atan2(-11, 15) * 180 / Math.PI
	},
	guest_quarters: {
		label: "Sương Phòng",
		file: "sub_scene/guest_quarters.glb",
		azimuth: Math.atan2(-11, 15) * 180 / Math.PI,
		chapter: "Thính Vũ Thiên",
		lightLabel: "Đèn Cửa Sương Phòng"
	},
	forge: {
		label: "Thiết Tượng Phố",
		file: "sub_scene/blacksmith.glb",
		azimuth: Math.atan2(11, 16) * 180 / Math.PI,
		kind: "outdoor",
		environment: "landscape",
		chapter: "Công Phường Thiên",
		lightLabel: "Đèn Lò Rèn"
	},
	back_mountain: {
		label: "Hậu Sơn",
		file: "sub_scene/back_mountain.glb",
		azimuth: Math.atan2(20, 28) * 180 / Math.PI,
		kind: "outdoor",
		environment: "landscape",
		entry: "Vào Núi",
		chapter: "Hậu Sơn Thiên",
		lightLabel: "Đèn Đá Cửa Động"
	},
	gate: {
		label: "Sơn Môn",
		file: "sub_scene/gate.glb",
		azimuth: Math.atan2(12, 26) * 180 / Math.PI,
		kind: "outdoor",
		environment: "landscape",
		entry: "Viếng Cổng",
		chapter: "Sơn Môn Thiên",
		lightLabel: "Đèn Lửa Sơn Môn"
	},
	training: {
		label: "Diễn Võ Trường",
		file: "sub_scene/training.glb",
		azimuth: Math.atan2(15, 29) * 180 / Math.PI,
		kind: "outdoor",
		environment: "landscape",
		entry: "Vào Trường",
		chapter: "Diễn Võ Thiên",
		lightLabel: "Đèn Lửa Diễn Võ Trường"
	},
	fields: {
		label: "Công Điền",
		file: "sub_scene/fields.glb",
		azimuth: Math.atan2(12, 24) * 180 / Math.PI,
		kind: "outdoor",
		environment: "landscape",
		entry: "Ra Ruộng",
		chapter: "Nông Tang Thiên",
		lightLabel: "Đèn Đá Bờ Ruộng"
	}
};
var INTERIOR_SCENES = Object.freeze(Object.fromEntries(Object.entries(scenes).map(([id, descriptor]) => [id, Object.freeze({
	...descriptor,
	inspect: true,
	npcPreview: "silhouette",
	returnLabel: "Về Cảnh Chính"
})])));
//#endregion
export { INTERIOR_SCENES as t };
