const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const { notebookRouter } = require('./routes');

const app = express();

app.use(bodyParser.json());
app.use('/api/notebooks', notebookRouter);

const PORT = process.env.PORT;

mongoose.connect(process.env.DB_URL).then(() => {
    console.log('Connected to the database successfully.');
    
    app.listen(PORT, () => {
        console.log(`Notebooks backend server is running on port ${PORT}`);
    });

}).catch(error => {
    console.error('Something went wrong:');
    console.error(error);
});

