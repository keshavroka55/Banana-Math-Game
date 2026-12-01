// versus.controller.js
import * as versusService from "./versus.service.js";

export const handleGetMatchHistory = async (req, res) => {
    const matches = await versusService.getMatchHistory(req.user.id);
    res.json({ matches });
};