import * as forumService from '../services/forum.service.js';
import { sendSuccess } from '../utils/response.js';

export const createPost = async (req, res, next) => {
  try {
    const post = await forumService.createPost(req.user, req.body);
    sendSuccess(res, { statusCode: 201, data: post });
  } catch (error) {
    next(error);
  }
};

export const listPosts = async (req, res, next) => {
  try {
    const result = await forumService.listPosts(req.user, req.validated.query);
    sendSuccess(res, { data: result });
  } catch (error) {
    next(error);
  }
};

export const getPost = async (req, res, next) => {
  try {
    const post = await forumService.getPost(req.params.id);
    sendSuccess(res, { data: post });
  } catch (error) {
    next(error);
  }
};

export const likePost = async (req, res, next) => {
  try {
    await forumService.likePost(req.user.id, req.params.id);
    sendSuccess(res, { statusCode: 201, message: 'Post liked successfully.' });
  } catch (error) {
    next(error);
  }
};

export const commentOnPost = async (req, res, next) => {
  try {
    const comment = await forumService.commentOnPost(req.user.id, req.params.id, req.body.commentText);
    sendSuccess(res, { statusCode: 201, data: comment });
  } catch (error) {
    next(error);
  }
};

// Admin Endpoints
export const pinPost = async (req, res, next) => {
  try {
    const post = await forumService.togglePin(req.params.id, req.body.isPinned);
    sendSuccess(res, { data: post });
  } catch (error) {
    next(error);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    await forumService.deletePost(req.params.id);
    sendSuccess(res, { message: 'Post deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req, res, next) => {
  try {
    await forumService.deleteComment(req.params.id);
    sendSuccess(res, { message: 'Comment deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
