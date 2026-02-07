const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const { Note } = require('./models');


const notebooksApiUrl = process.env.NOTEBOOKS_API_URL;
const noteRouter = express.Router();


const validateId = (req, res, next) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid note ID' });
    }

    next();
}


/**
 * Create new notes: POST '/'
 * Retrieve all notes: GET '/'
 * Retrieve a note by ID: GET '/:id'
 * Update a note by ID: PUT '/:id'
 * Delete a note by ID: DELETE '/:id'
 */

noteRouter.post('/', async (req, res) => {
    try {
        const { title, content, notebookId } = req.body;

        let validatedNotebookId = null;

        if (!notebookId) {
            console.info({
                message: 'No notebookId provided, creating note without notebook association'
            });
        } else if (!mongoose.Types.ObjectId.isValid(notebookId)) {
            return res.status(400).json({ error: 'Invalid notebook ID' });
        } else {
            try {
                await axios.get(`${notebooksApiUrl}/${notebookId}`);
            } catch (error) {
                const jsonError = error.toJSON(); // available in axios errors

                if (jsonError.status === 404) {
                    return res.status(400).json({ error: 'Notebook not found', notebookId });
                } else {
                    console.error({
                        message:
                            'Error validating notebook ID. Upstream notebooks service not available. Storing note with provided ID for later validation. ',
                        notebookId,
                        error: error.message,
                    });
                }
            } finally {
                // If we reach here, either the notebook was validated or the upstream service is down.
                validatedNotebookId = notebookId;
            }
        }

        if (!title || !content) {
            return res.status(400).json({ error: 'Title and content fields are required' });
        }

        const note = new Note({ title, content, notebookId: validatedNotebookId });
        await note.save();

        return res.status(201).json({ data: note });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

noteRouter.get('/', async (req, res) => {
    try {
        const notes = await Note.find();

        return res.status(200).json({ data: notes });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

noteRouter.get('/:id', validateId, async (req, res) => {
    try {

        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        return res.status(200).json({ data: note });

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

noteRouter.put('/:id', validateId, async (req, res) => {
    try {
        const { title, content } = req.body;

        const note = await Note.findByIdAndUpdate(
            req.params.id,
            { title, content },
            { new: true }
        );

        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        return res.status(200).json({ data: note });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

noteRouter.delete('/:id', validateId, async (req, res) => {
    try {

        const note = await Note.findByIdAndDelete(req.params.id);

        if (!note) {
            return res.status(404).json({ error: 'Note not found' });
        }

        return res.status(204).end();
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
});

module.exports = {
    noteRouter
};