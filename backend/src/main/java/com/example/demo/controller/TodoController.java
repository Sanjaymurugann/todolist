package com.example.demo.controller;

import com.example.demo.model.Todo;
import org.springframework.web.bind.annotation.*;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

@RestController
@RequestMapping("/api/todos")
@CrossOrigin(origins = "*") // Allow requests from any origin (React dev server, etc.)
public class TodoController {

    private final List<Todo> todos = new CopyOnWriteArrayList<>(Arrays.asList(
        new Todo(UUID.randomUUID().toString(), "Design a stunning Todo UI", true),
        new Todo(UUID.randomUUID().toString(), "Build Spring Boot REST API", true),
        new Todo(UUID.randomUUID().toString(), "Connect React to Spring Boot backend", false),
        new Todo(UUID.randomUUID().toString(), "Implement task filters and stats", false)
    ));

    @GetMapping
    public List<Todo> getAllTodos() {
        return todos;
    }

    @PostMapping
    public Todo createTodo(@RequestBody Todo todo) {
        if (todo.getId() == null || todo.getId().isEmpty()) {
            todo.setId(UUID.randomUUID().toString());
        }
        // New todos are active by default if not specified
        todos.add(todo);
        return todo;
    }

    @PutMapping("/{id}")
    public Todo updateTodo(@PathVariable String id, @RequestBody Todo updatedTodo) {
        for (int i = 0; i < todos.size(); i++) {
            Todo todo = todos.get(i);
            if (todo.getId().equals(id)) {
                todo.setTitle(updatedTodo.getTitle());
                todo.setCompleted(updatedTodo.isCompleted());
                return todo;
            }
        }
        throw new IllegalArgumentException("Todo with ID " + id + " not found");
    }

    @DeleteMapping("/{id}")
    public void deleteTodo(@PathVariable String id) {
        todos.removeIf(todo -> todo.getId().equals(id));
    }
}
