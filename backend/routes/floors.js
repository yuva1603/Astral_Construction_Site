const express = require('express');
const { createFloors } = require('../live/floors');
const { publish } = require('../live/bus');

const router = express.Router();
const floors = createFloors({ onChange: (change) => publish('/topic/floors', change) });

const reply = (res, { status, ...body }) => res.status(status).json(body);

router.get('/', (req, res) => res.json(floors.snapshot()));
router.post('/:floor/hold', (req, res) => reply(res, floors.hold(Number(req.params.floor), req.ip)));
router.delete('/:floor/hold', (req, res) => reply(res, floors.release(Number(req.params.floor), String((req.body || {}).token || ''))));

module.exports = router;
module.exports.floors = floors;
