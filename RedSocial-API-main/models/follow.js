const { Schema, model } = require("mongoose");

const FollowSchema = Schema({
    follower_id: {
        type: Schema.ObjectId,
        ref: "User",
        required: true
    },
    followed_id: {
        type: Schema.ObjectId,
        ref: "User",
        required: true
    },
    created_at: {
        type: Date,
        default: Date.now
    }
});

module.exports = model("Follow", FollowSchema, "follows");