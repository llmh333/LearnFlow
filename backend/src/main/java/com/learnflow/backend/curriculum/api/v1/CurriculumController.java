package com.learnflow.backend.curriculum.api.v1;

import com.learnflow.backend.common.web.ApiPaths;
import com.learnflow.backend.curriculum.CurriculumService;
import com.learnflow.backend.curriculum.dto.response.CourseResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiPaths.V1.Curriculum.BASE)
public class CurriculumController {

    private final CurriculumService curriculumService;

    public CurriculumController(CurriculumService curriculumService) {
        this.curriculumService = curriculumService;
    }

    @GetMapping(ApiPaths.V1.Curriculum.COURSES)
    public List<CourseResponse> listCourses() {
        return curriculumService.listCourses();
    }
}
